from __future__ import annotations

import asyncio
import json
import uuid
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.agents.orchestrator import AgentOrchestrator
from backend.app.core.config import settings
from backend.app.core.database import async_session_factory
from backend.app.core.logging import logger
from backend.app.schemas.conversation import ChatTurnRequest, ChatTurnResponse
from backend.app.services.conversation_service import ConversationService
from backend.app.services.trip_service import TripService

ws_router = APIRouter(tags=["Voice WebSocket Gateway"])
orchestrator = AgentOrchestrator()


class ConnectionManager:
    """Manages active WebSocket client connections."""
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"WebSocket client connected. Total active: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        logger.info(f"WebSocket client disconnected. Remaining: {len(self.active_connections)}")

    async def send_json(self, websocket: WebSocket, payload: Dict[str, Any]):
        try:
            await websocket.send_json(payload)
        except Exception as e:
            logger.debug(f"Failed to send WS message: {e}")


manager = ConnectionManager()


@ws_router.websocket("/ws/voice")
async def websocket_voice_endpoint(websocket: WebSocket):
    """
    Real-time bi-directional voice and text stream gateway.
    Handles voice state synchronization, live tool telemetry, and instant barge-in interrupts.
    """
    await manager.connect(websocket)
    conversation_id = str(uuid.uuid4())
    active_trip_id: Optional[str] = None

    try:
        # Initial greeting state including live LLM provider status
        await manager.send_json(websocket, {
            "type": "agent_state",
            "state": "idle",
            "conversation_id": conversation_id,
            **orchestrator.get_provider_info(),
        })

        while True:
            raw_text = await websocket.receive_text()
            try:
                msg = json.loads(raw_text)
            except json.JSONDecodeError:
                await manager.send_json(websocket, {
                    "type": "error",
                    "message": "Invalid JSON format payload.",
                })
                continue

            msg_type = msg.get("type", "")

            # 1. Heartbeat Ping/Pong
            if msg_type == "ping":
                await manager.send_json(websocket, {"type": "pong"})
                continue

            # 2. Voice State: User started speaking
            if msg_type == "voice_start":
                await manager.send_json(websocket, {
                    "type": "agent_state",
                    "state": "listening",
                })
                continue

            # 3. Voice Interrupt: Barge-in signal from client
            if msg_type == "voice_interrupt":
                logger.info(f"User triggered barge-in interrupt on conversation={conversation_id}")
                await manager.send_json(websocket, {
                    "type": "agent_state",
                    "state": "idle",
                    "interrupted": True,
                })
                continue

            # 4. Inbound User Speech Transcript or Text Message
            if msg_type in ["voice_chunk", "text_message", "message"]:
                user_text = msg.get("text", "").strip()
                if not user_text:
                    continue

                if msg.get("conversation_id"):
                    conversation_id = msg["conversation_id"]
                if msg.get("trip_id"):
                    active_trip_id = msg["trip_id"]

                try:
                    # Emit Thinking State
                    await manager.send_json(websocket, {
                        "type": "agent_state",
                        "state": "thinking",
                        "user_text": user_text,
                    })

                    turn_res: Optional[ChatTurnResponse] = None
                    # Process Turn with Database Session + Live Token Streaming
                    async with async_session_factory() as db:
                        try:
                            conv = await ConversationService.get_or_create(
                                db=db,
                                conversation_id=conversation_id,
                                trip_id=active_trip_id,
                            )
                            await ConversationService.maybe_set_title(db, conv, user_text)
                            effective_trip_id = active_trip_id or (str(conv.active_trip_id) if conv.active_trip_id else None)
                            history = await ConversationService.get_conversation_history(
                                db, conversation_id, limit=settings.MAX_CONVERSATION_HISTORY_TURNS
                            )

                            trip_context: Dict[str, Any] = {}
                            if effective_trip_id:
                                trip = await TripService.get_trip(db, effective_trip_id)
                                if trip:
                                    active_it = next((it for it in trip.itineraries if it.is_active), None)
                                    if trip.start_date and trip.end_date:
                                        total_days = max(1, (trip.end_date - trip.start_date).days)
                                    elif active_it and active_it.days:
                                        total_days = len(active_it.days)
                                    else:
                                        total_days = 3
                                    trip_context = {
                                        "trip_id": str(trip.id),
                                        "destination": trip.destination,
                                        "origin": trip.origin,
                                        "total_days": total_days,
                                        "total_budget": float(trip.total_budget or 1500.0),
                                        "currency": trip.currency or "USD",
                                    }
                                    if active_it:
                                        trip_context["itinerary"] = TripService.map_db_itinerary_to_schema(active_it, trip=trip).model_dump()

                            req = ChatTurnRequest(
                                conversation_id=conversation_id,
                                message=user_text,
                                is_voice=(msg_type == "voice_chunk"),
                                trip_id=effective_trip_id,
                            )

                            # Stream live tokens & tool telemetry
                            async for event in orchestrator.process_turn_stream(
                                request=req,
                                conversation_history=history,
                                active_trip_context=trip_context,
                            ):
                                ev_type = event.get("type")
                                if ev_type == "final":
                                    turn_res = event["response"]
                                else:
                                    await manager.send_json(websocket, event)

                            if turn_res is None:
                                raise RuntimeError("Orchestrator stream ended without final response.")

                            # Handle Itinerary Creation/Update
                            if turn_res.itinerary:
                                switched_trip = effective_trip_id is not None and turn_res.active_trip_id is None
                                if not effective_trip_id or switched_trip:
                                    from backend.app.schemas.trip import TripCreate
                                    new_trip = await TripService.create_trip(
                                        db,
                                        TripCreate(
                                            title=f"{turn_res.itinerary.destination} Trip",
                                            destination=turn_res.itinerary.destination,
                                            total_budget=turn_res.itinerary.total_estimated_cost,
                                            currency=turn_res.itinerary.currency,
                                        ),
                                    )
                                    effective_trip_id = str(new_trip.id)
                                    conv.active_trip_id = effective_trip_id

                                active_trip_id = effective_trip_id
                                turn_res.itinerary.trip_id = effective_trip_id
                                turn_res.active_trip_id = effective_trip_id
                                await TripService.save_itinerary_version(db, effective_trip_id, turn_res.itinerary)

                                # Emit Structured Itinerary Update to UI
                                await manager.send_json(websocket, {
                                    "type": "itinerary_update",
                                    "itinerary": turn_res.itinerary.model_dump(mode="json"),
                                    "active_trip_id": effective_trip_id,
                                })

                            # Record Turn
                            await ConversationService.record_turn(
                                db=db,
                                conversation_id=conversation_id,
                                user_text=user_text,
                                turn_response=turn_res,
                            )

                            await db.commit()
                        except Exception:
                            await db.rollback()
                            raise

                    # Emit Speaking State & Spoken Audio Response (finalizes streamed bubble)
                    await manager.send_json(websocket, {
                        "type": "agent_state",
                        "state": "speaking",
                        "message_id": turn_res.message_id,
                        "spoken_text": turn_res.spoken_text,
                        "visual_content": turn_res.visual_content,
                        "tool_calls": [tc.model_dump() for tc in turn_res.tool_calls],
                        "tool_results": [tr.model_dump() for tr in turn_res.tool_results],
                        "itinerary": turn_res.itinerary.model_dump(mode="json") if turn_res.itinerary else None,
                        "conversation_id": conversation_id,
                        "active_trip_id": active_trip_id,
                        "provider_name": turn_res.provider_name,
                        "model_name": turn_res.model_name,
                        "is_live_llm": turn_res.is_live_llm,
                    })
                except Exception as exc:
                    logger.error(f"Error handling message turn in WebSocket: {exc}", exc_info=True)
                    await manager.send_json(websocket, {
                        "type": "error",
                        "message": "Unable to process message. Please try again.",
                        "conversation_id": conversation_id,
                    })
                    await manager.send_json(websocket, {
                        "type": "agent_state",
                        "state": "idle",
                        "conversation_id": conversation_id,
                    })

    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as exc:
        logger.error(f"WebSocket error: {exc}", exc_info=True)
        manager.disconnect(websocket)
