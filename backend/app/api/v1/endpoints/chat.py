from __future__ import annotations

import json
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.agents.orchestrator import AgentOrchestrator
from backend.app.core.config import settings
from backend.app.core.database import async_session_factory, get_db
from backend.app.core.logging import logger
from backend.app.schemas.conversation import (
    ChatTurnRequest,
    ChatTurnResponse,
    ConversationRead,
    ConversationSummary,
)
from backend.app.services.conversation_service import ConversationService
from backend.app.services.trip_service import TripService
from backend.app.tools.providers.live import is_configured_key

router = APIRouter(prefix="/chat", tags=["Chat & Voice Interaction"])

# Shared orchestrator instance
orchestrator = AgentOrchestrator()


def _build_trip_context(trip) -> Dict[str, Any]:
    active_itinerary = next((it for it in trip.itineraries if it.is_active), None)
    if trip.start_date and trip.end_date:
        total_days = max(1, (trip.end_date - trip.start_date).days)
    elif active_itinerary and active_itinerary.days:
        total_days = len(active_itinerary.days)
    else:
        total_days = 3
    trip_context: Dict[str, Any] = {
        "trip_id": str(trip.id),
        "destination": trip.destination,
        "origin": trip.origin,
        "total_days": total_days,
        "total_budget": float(trip.total_budget or 1500.0),
        "currency": trip.currency or "USD",
    }
    if active_itinerary:
        schema_itin = TripService.map_db_itinerary_to_schema(active_itinerary, trip=trip)
        trip_context["itinerary"] = schema_itin.model_dump()
    return trip_context


@router.get("/status")
async def get_chat_status() -> Dict[str, Any]:
    """Reports active LLM provider, live API key readiness, and long-conversation limit."""
    info = orchestrator.get_provider_info()
    return {
        **info,
        "configured_provider": settings.LLM_PROVIDER,
        "max_history_turns": settings.MAX_CONVERSATION_HISTORY_TURNS,
        "keys_configured": {
            "gemini": is_configured_key(settings.GEMINI_API_KEY),
            "openai": is_configured_key(settings.OPENAI_API_KEY),
            "groq": is_configured_key(settings.GROQ_API_KEY),
            "unsplash": is_configured_key(settings.UNSPLASH_ACCESS_KEY),
            "pexels": is_configured_key(settings.PEXELS_API_KEY),
            "openweather": is_configured_key(settings.OPENWEATHER_API_KEY),
            "exchangerate": is_configured_key(settings.EXCHANGERATE_API_KEY),
            "amadeus": is_configured_key(settings.AMADEUS_CLIENT_ID) and is_configured_key(settings.AMADEUS_CLIENT_SECRET),
        },
        "prefer_live_free_apis": settings.PREFER_LIVE_FREE_APIS,
    }


@router.get("/conversations", response_model=List[ConversationSummary])
async def list_conversations(
    user_id: Optional[str] = Query(default=None),
    limit: int = Query(default=30, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
) -> List[ConversationSummary]:
    """List saved multi-turn chat sessions ordered by most recently updated."""
    convs = await ConversationService.list_conversations(db, user_id=user_id, limit=limit)
    return [
        ConversationSummary(
            id=str(c.id),
            title=c.title,
            active_trip_id=str(c.active_trip_id) if c.active_trip_id else None,
            message_count=len(c.messages or []),
            created_at=c.created_at,
            updated_at=c.updated_at,
        )
        for c in convs
    ]


@router.get("/conversations/{conversation_id}", response_model=ConversationRead)
async def get_conversation_detail(
    conversation_id: str,
    db: AsyncSession = Depends(get_db),
) -> ConversationRead:
    """Fetch a full conversation with all messages so long sessions persist across reloads."""
    conv = await ConversationService.get_conversation(db, conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return ConversationRead.model_validate(conv)


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_conversation(
    conversation_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Delete a saved conversation and its messages."""
    ok = await ConversationService.delete_conversation(db, conversation_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return None


@router.post("/stream")
async def stream_chat_message(request: ChatTurnRequest):
    """
    Real-time Server-Sent Events (SSE) chat endpoint for ChatGPT/Gemini-style live token streaming.
    """
    async def event_generator():
        async with async_session_factory() as db:
            try:
                conv = await ConversationService.get_or_create(
                    db=db,
                    conversation_id=request.conversation_id,
                    user_id=request.user_id,
                    trip_id=request.trip_id,
                )
                conv_id = str(conv.id)
                effective_trip_id = request.trip_id or (str(conv.active_trip_id) if conv.active_trip_id else None)
                await ConversationService.maybe_set_title(db, conv, request.message)

                history = await ConversationService.get_conversation_history(
                    db, conv_id, limit=settings.MAX_CONVERSATION_HISTORY_TURNS
                )

                trip_context: Dict[str, Any] = {}
                if effective_trip_id:
                    trip = await TripService.get_trip(db, effective_trip_id)
                    if trip:
                        trip_context = _build_trip_context(trip)

                stream_req = request.model_copy(update={"conversation_id": conv_id})

                async for event in orchestrator.process_turn_stream(
                    request=stream_req,
                    conversation_history=history,
                    active_trip_context=trip_context,
                ):
                    if event.get("type") == "final":
                        turn_response: ChatTurnResponse = event["response"]
                        turn_response.conversation_id = conv_id

                        if turn_response.itinerary:
                            switched_trip = effective_trip_id is not None and turn_response.active_trip_id is None
                            if not effective_trip_id or switched_trip:
                                from backend.app.schemas.trip import TripCreate
                                new_trip = await TripService.create_trip(
                                    db,
                                    TripCreate(
                                        user_id=request.user_id,
                                        title=f"{turn_response.itinerary.destination} Trip",
                                        destination=turn_response.itinerary.destination,
                                        total_budget=turn_response.itinerary.total_estimated_cost,
                                        currency=turn_response.itinerary.currency,
                                    ),
                                )
                                effective_trip_id = str(new_trip.id)
                                conv.active_trip_id = effective_trip_id

                            turn_response.itinerary.trip_id = effective_trip_id
                            turn_response.active_trip_id = effective_trip_id
                            await TripService.save_itinerary_version(db, effective_trip_id, turn_response.itinerary)

                        await ConversationService.record_turn(
                            db=db,
                            conversation_id=conv_id,
                            user_text=request.message,
                            turn_response=turn_response,
                        )
                        await db.commit()
                        payload = {"type": "final", "response": turn_response.model_dump(mode="json")}
                        yield f"data: {json.dumps(payload)}\n\n"
                    else:
                        yield f"data: {json.dumps(event)}\n\n"
            except Exception as exc:
                await db.rollback()
                logger.error(f"Error in stream_chat_message: {exc}", exc_info=True)
                yield f"data: {json.dumps({'type': 'error', 'message': 'An unexpected error occurred while streaming.'})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/message", response_model=ChatTurnResponse)
async def send_chat_message(
    request: ChatTurnRequest,
    db: AsyncSession = Depends(get_db),
) -> ChatTurnResponse:
    """
    Process an inbound user message or transcribed voice turn.
    Returns dual output: concise spoken text (TTS-ready) and visual markdown / itinerary payload.
    """
    try:
        # 1. Retrieve or create conversation session
        conv = await ConversationService.get_or_create(
            db=db,
            conversation_id=request.conversation_id,
            user_id=request.user_id,
            trip_id=request.trip_id,
        )
        conv_id = str(conv.id)
        effective_trip_id = request.trip_id or (str(conv.active_trip_id) if conv.active_trip_id else None)
        await ConversationService.maybe_set_title(db, conv, request.message)

        # 2. Load full long-conversation history window
        history = await ConversationService.get_conversation_history(
            db, conv_id, limit=settings.MAX_CONVERSATION_HISTORY_TURNS
        )

        # 3. Load active trip context if associated
        trip_context: Dict[str, Any] = {}
        if effective_trip_id:
            trip = await TripService.get_trip(db, effective_trip_id)
            if trip:
                trip_context = _build_trip_context(trip)

        # 4. Execute Turn through Agent Orchestrator
        turn_response = await orchestrator.process_turn(
            request=request,
            conversation_history=history,
            active_trip_context=trip_context,
        )
        turn_response.conversation_id = conv_id

        # 5. Persist updated Itinerary if one was generated or modified
        if turn_response.itinerary:
            switched_trip = effective_trip_id is not None and turn_response.active_trip_id is None
            if not effective_trip_id or switched_trip:
                # Create a new Trip entity for this planned itinerary
                from backend.app.schemas.trip import TripCreate
                new_trip = await TripService.create_trip(
                    db,
                    TripCreate(
                        user_id=request.user_id,
                        title=f"{turn_response.itinerary.destination} Trip",
                        destination=turn_response.itinerary.destination,
                        total_budget=turn_response.itinerary.total_estimated_cost,
                        currency=turn_response.itinerary.currency,
                    ),
                )
                effective_trip_id = str(new_trip.id)
                conv.active_trip_id = effective_trip_id

            turn_response.itinerary.trip_id = effective_trip_id
            turn_response.active_trip_id = effective_trip_id
            await TripService.save_itinerary_version(db, effective_trip_id, turn_response.itinerary)

        # 6. Record conversation turn & tool traces
        await ConversationService.record_turn(
            db=db,
            conversation_id=conv_id,
            user_text=request.message,
            turn_response=turn_response,
        )

        return turn_response

    except Exception as exc:
        logger.error(f"Error in send_chat_message: {exc}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred while processing your message. Please try again.",
        )
