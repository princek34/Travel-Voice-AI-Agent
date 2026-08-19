from __future__ import annotations

import uuid
from typing import Any, Dict, List, Optional
from pydantic import BaseModel

from backend.app.agents.intent import IntentClassifier, IntentClassificationResult, TravelIntent
from backend.app.agents.prompts import VOYAGER_SYSTEM_PROMPT
from backend.app.agents.providers.base import BaseLLMProvider, LLMMessage, LLMResponse
from backend.app.agents.providers.factory import get_llm_provider
from backend.app.core.config import settings
from backend.app.core.logging import logger
from backend.app.schemas.conversation import ChatTurnRequest, ChatTurnResponse
from backend.app.schemas.itinerary import (
    ActivitySchema,
    DaySchema,
    BudgetBreakdownSchema,
    ItinerarySchema,
)
from backend.app.schemas.tool import ToolCallSchema, ToolResultSchema


class AgentOrchestrator:
    """
    Core AI Agent Orchestrator.
    Manages multi-turn conversation flow, intent understanding, tool execution hooks,
    and dual-channel response generation (spoken voice + visual UI).
    """

    def __init__(self, provider: Optional[BaseLLMProvider] = None):
        self.provider = provider or get_llm_provider()

    async def process_turn(
        self,
        request: ChatTurnRequest,
        conversation_history: Optional[List[Dict[str, Any]]] = None,
        active_trip_context: Optional[Dict[str, Any]] = None,
    ) -> ChatTurnResponse:
        """
        Executes a single conversational agent turn.
        """
        conv_id = request.conversation_id or str(uuid.uuid4())
        msg_id = str(uuid.uuid4())
        user_text = request.message.strip()

        logger.info(f"Processing turn for session={conv_id} is_voice={request.is_voice} text='{user_text[:60]}...'")

        # 1. Intent Classification & Entity Extraction
        intent_res: IntentClassificationResult = await IntentClassifier.classify(
            message=user_text,
            context=active_trip_context,
            provider=self.provider,
        )
        logger.debug(f"Intent classified: {intent_res.intent.value} (conf={intent_res.confidence})")

        # 2. Build Contextual Messages for LLM
        messages = self._build_prompt_messages(
            user_text=user_text,
            intent_res=intent_res,
            history=conversation_history or [],
            trip_context=active_trip_context,
        )

        # 3. LLM Generation with Error Handling & Fallbacks
        try:
            llm_response = await self.provider.generate_text(messages)
            visual_content = llm_response.content
            spoken_text = llm_response.spoken_text or self._derive_spoken_summary(visual_content, intent_res)
        except Exception as e:
            logger.error(f"Provider generation failed: {e}", exc_info=True)
            visual_content = (
                "⚠️ I encountered a temporary connection issue while reaching our AI planning service. "
                "Please try again or refine your query."
            )
            spoken_text = "I'm having a brief connection issue. Please try again in a moment."

        # 4. Enforce Spoken Text Word Limit (Max 45 words)
        spoken_text = self._enforce_spoken_brevity(spoken_text)

        # 5. Determine Itinerary or Visual Cards (Placeholder for Phase 3 tool results)
        generated_itinerary = None
        if intent_res.intent in [TravelIntent.TRIP_PLANNING, TravelIntent.ITINERARY_CREATE]:
            generated_itinerary = self._build_provisional_itinerary(intent_res, active_trip_context)

        return ChatTurnResponse(
            conversation_id=conv_id,
            message_id=msg_id,
            role="assistant",
            visual_content=visual_content,
            spoken_text=spoken_text,
            tool_calls=[],
            tool_results=[],
            itinerary=generated_itinerary,
            active_trip_id=request.trip_id or (generated_itinerary.trip_id if generated_itinerary else None),
        )

    def _build_prompt_messages(
        self,
        user_text: str,
        intent_res: IntentClassificationResult,
        history: List[Dict[str, Any]],
        trip_context: Optional[Dict[str, Any]] = None,
    ) -> List[LLMMessage]:
        """
        Assembles system instructions, historical context, and current user input.
        """
        system_content = VOYAGER_SYSTEM_PROMPT
        if trip_context:
            system_content += f"\n--- ACTIVE TRIP CONTEXT ---\n{trip_context}"

        messages: List[LLMMessage] = [
            LLMMessage(role="system", content=system_content)
        ]

        # Append recent conversation history (capped by MAX_CONVERSATION_HISTORY_TURNS)
        max_turns = settings.MAX_CONVERSATION_HISTORY_TURNS
        recent_history = history[-max_turns:] if len(history) > max_turns else history
        for msg in recent_history:
            role = msg.get("role", "user")
            content = msg.get("content", "")
            if role in ["user", "assistant", "system"]:
                messages.append(LLMMessage(role=role, content=content))

        # Append current user message
        messages.append(LLMMessage(role="user", content=user_text))
        return messages

    def _derive_spoken_summary(
        self, visual_text: str, intent_res: IntentClassificationResult
    ) -> str:
        """
        Derives a concise, natural conversational spoken summary if LLM did not provide one.
        """
        lines = [l.strip() for l in visual_text.split("\n") if l.strip() and not l.startswith("#") and not l.startswith("*") and not l.startswith("-")]
        if lines:
            first_sentence = lines[0]
            # Strip markdown links and bold marks
            first_sentence = first_sentence.replace("**", "").replace("__", "").replace("`", "")
            return first_sentence[:200]

        dest = intent_res.entities.destination or "your destination"
        return f"I've updated your travel plans for {dest}. Take a look at the details on your screen."

    def _enforce_spoken_brevity(self, text: str, max_words: int = 45) -> str:
        """
        Strictly caps spoken text to maximum words to preserve voice ergonomics.
        """
        # Clean markdown symbols
        cleaned = text.replace("*", "").replace("#", "").replace("`", "").replace(">", "").strip()
        words = cleaned.split()
        if len(words) > max_words:
            truncated = " ".join(words[:max_words])
            # Ensure sentence finishes with period
            if not truncated.endswith((".", "!", "?")):
                truncated += "..."
            return truncated
        return cleaned

    def _build_provisional_itinerary(
        self, intent_res: IntentClassificationResult, trip_context: Optional[Dict[str, Any]]
    ) -> ItinerarySchema:
        """
        Builds a provisional structured itinerary schema from extracted entities.
        """
        dest = intent_res.entities.destination or (trip_context.get("destination") if trip_context else "Featured Destination")
        duration = intent_res.entities.duration_days or (trip_context.get("duration_days") if trip_context else 3)
        curr = intent_res.entities.currency or "USD"
        budget = intent_res.entities.budget_amount or 1500.0

        days = []
        for i in range(1, duration + 1):
            days.append(
                DaySchema(
                    day_number=i,
                    theme=f"Exploring {dest} - Day {i}",
                    weather_summary="☀️ 22°C Clear",
                    day_estimated_cost=round(budget / duration, 2),
                    activities=[
                        ActivitySchema(
                            time_slot="Morning",
                            start_time="09:00 AM",
                            title=f"Iconic Landmarks of {dest}",
                            description=f"Morning walking tour around central {dest}.",
                            duration_minutes=120,
                            estimated_cost=25.0,
                            category="attraction",
                        ),
                        ActivitySchema(
                            time_slot="Afternoon",
                            start_time="01:00 PM",
                            title="Local Culinary Tasting",
                            description="Authentic lunch tasting at popular regional eatery.",
                            duration_minutes=75,
                            estimated_cost=35.0,
                            category="dining",
                        ),
                        ActivitySchema(
                            time_slot="Evening",
                            start_time="06:00 PM",
                            title="Sunset View & Leisure Walk",
                            description="Scenic sunset viewpoint and evening stroll.",
                            duration_minutes=90,
                            estimated_cost=0.0,
                            category="leisure",
                        ),
                    ],
                )
            )

        breakdown = BudgetBreakdownSchema(
            accommodation=round(budget * 0.4, 2),
            flights_and_transit=round(budget * 0.3, 2),
            dining_and_food=round(budget * 0.18, 2),
            activities_and_tickets=round(budget * 0.12, 2),
            emergency_buffer=0.0,
            total=budget,
        )

        return ItinerarySchema(
            destination=dest,
            total_days=duration,
            currency=curr,
            total_estimated_cost=budget,
            budget_breakdown=breakdown,
            days=days,
            notes=f"Personalized baseline itinerary for {duration} days in {dest}.",
        )
