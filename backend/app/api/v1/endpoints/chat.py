from __future__ import annotations

from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.agents.orchestrator import AgentOrchestrator
from backend.app.core.config import settings
from backend.app.core.database import get_db
from backend.app.core.logging import logger
from backend.app.schemas.conversation import ChatTurnRequest, ChatTurnResponse
from backend.app.services.conversation_service import ConversationService
from backend.app.services.trip_service import TripService

router = APIRouter(prefix="/chat", tags=["Chat & Voice Interaction"])

# Shared orchestrator instance
orchestrator = AgentOrchestrator()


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

        # 2. Load full long-conversation history window
        history = await ConversationService.get_conversation_history(
            db, conv_id, limit=settings.MAX_CONVERSATION_HISTORY_TURNS
        )

        # 3. Load active trip context if associated
        trip_context: Dict[str, Any] = {}
        if effective_trip_id:
            trip = await TripService.get_trip(db, effective_trip_id)
            if trip:
                active_itinerary = next((it for it in trip.itineraries if it.is_active), None)
                if trip.start_date and trip.end_date:
                    total_days = max(1, (trip.end_date - trip.start_date).days)
                elif active_itinerary and active_itinerary.days:
                    total_days = len(active_itinerary.days)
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
                if active_itinerary:
                    schema_itin = TripService.map_db_itinerary_to_schema(active_itinerary, trip=trip)
                    trip_context["itinerary"] = schema_itin.model_dump()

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
