from __future__ import annotations

import asyncio
import re
import time
import uuid
from typing import Any, Dict, List, Optional
from pydantic import BaseModel

from backend.app.agents.intent import (
    IntentClassifier,
    IntentClassificationResult,
    TravelIntent,
    ExtractedEntities,
)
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
from backend.app.tools.registry import ToolRegistry, get_default_tool_registry


class AgentOrchestrator:
    """
    Core AI Agent Orchestrator.
    Manages multi-turn conversation flow, intent understanding, autonomous tool execution,
    and dual-channel response generation (spoken audio <= 45 words + visual Markdown/cards).
    """

    def __init__(
        self,
        provider: Optional[BaseLLMProvider] = None,
        tool_registry: Optional[ToolRegistry] = None,
    ):
        self.provider = provider or get_llm_provider()
        self.tool_registry = tool_registry or get_default_tool_registry()

    async def process_turn(
        self,
        request: ChatTurnRequest,
        conversation_history: Optional[List[Dict[str, Any]]] = None,
        active_trip_context: Optional[Dict[str, Any]] = None,
    ) -> ChatTurnResponse:
        """
        Executes a single conversational agent turn with autonomous tool dispatching.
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

        # 2. Determine and Execute Relevant Tools
        tool_calls, tool_results, tool_data_map = await self._dispatch_tools(
            user_text=user_text,
            intent_res=intent_res,
            trip_context=active_trip_context,
        )

        # 3. Build Contextual Messages for LLM including tool execution outcomes
        messages = self._build_prompt_messages(
            user_text=user_text,
            intent_res=intent_res,
            history=conversation_history or [],
            trip_context=active_trip_context,
            tool_data_map=tool_data_map,
        )

        # 4. LLM Generation with Error Handling & Fallbacks
        try:
            llm_response = await self.provider.generate_text(messages)
            visual_content = llm_response.content
            spoken_text = llm_response.spoken_text or self._derive_spoken_summary(visual_content, intent_res, tool_data_map)
        except Exception as e:
            logger.error(f"Provider generation failed: {e}", exc_info=True)
            visual_content = self._build_fallback_visual_content(intent_res, tool_data_map)
            spoken_text = self._derive_spoken_summary(visual_content, intent_res, tool_data_map)

        # 5. Enforce Spoken Text Word Limit (Max 45 words)
        spoken_text = self._enforce_spoken_brevity(spoken_text)

        # 6. Extract or Synthesize Itinerary Schema
        generated_itinerary = self._resolve_itinerary_payload(
            intent_res=intent_res,
            tool_data_map=tool_data_map,
            active_trip_context=active_trip_context,
        )

        return ChatTurnResponse(
            conversation_id=conv_id,
            message_id=msg_id,
            role="assistant",
            visual_content=visual_content,
            spoken_text=spoken_text,
            tool_calls=tool_calls,
            tool_results=tool_results,
            itinerary=generated_itinerary,
            active_trip_id=request.trip_id or (generated_itinerary.trip_id if generated_itinerary else None),
        )

    async def _dispatch_tools(
        self,
        user_text: str,
        intent_res: IntentClassificationResult,
        trip_context: Optional[Dict[str, Any]],
    ) -> tuple[List[ToolCallSchema], List[ToolResultSchema], Dict[str, Any]]:
        """
        Determines tool execution plan based on intent and extracted entities,
        executes registered tools in parallel, and records structured execution logs.
        """
        entities = intent_res.entities
        planned_calls: List[tuple[str, Dict[str, Any]]] = []
        destination = entities.destination or (trip_context.get("destination") if trip_context else None)
        origin = entities.origin or (trip_context.get("origin") if trip_context else None)
        budget = entities.budget_amount or (trip_context.get("total_budget") if trip_context else 1500.0)
        currency = entities.currency or (trip_context.get("currency") if trip_context else "USD")
        duration = entities.duration_days or (trip_context.get("total_days") if trip_context else 3)

        intent = intent_res.intent

        if intent == TravelIntent.WEATHER_QUERY and destination:
            planned_calls.append(("weather", {"city": destination, "days": duration or 3}))

        elif intent == TravelIntent.FLIGHT_SEARCH:
            if destination:
                planned_calls.append(("flight_search", {
                    "origin": origin or "NYC",
                    "destination": destination,
                    "passengers": entities.traveler_count or 1,
                    "cabin_class": "economy",
                }))

        elif intent == TravelIntent.HOTEL_SEARCH and destination:
            planned_calls.append(("hotel_search", {
                "city": destination,
                "nights": duration or 3,
                "guests": entities.traveler_count or 2,
            }))

        elif intent == TravelIntent.DESTINATION_SEARCH and destination:
            planned_calls.append(("destination_search", {
                "destination": destination,
                "interests": [],
            }))

        elif intent == TravelIntent.CURRENCY_QUERY:
            from_curr = entities.currency or "USD"
            to_curr = "EUR" if from_curr == "USD" else "USD"
            amount = entities.budget_amount or 100.0
            planned_calls.append(("currency_convert", {
                "from_currency": from_curr,
                "to_currency": to_curr,
                "amount": amount,
            }))

        elif intent in [TravelIntent.ITINERARY_UPDATE, TravelIntent.ITINERARY_DELETE, TravelIntent.TRIP_UPDATE]:
            target_day = entities.target_day or self._extract_target_day(user_text) or 1
            slot = self._extract_time_slot(user_text) or "Afternoon"
            existing_itin = trip_context.get("itinerary") if trip_context else None

            planned_calls.append(("itinerary_planner", {
                "action": "modify",
                "target_day": target_day,
                "slot": slot,
                "modification_type": "replace_activity" if "swap" in user_text.lower() or "change" in user_text.lower() or "replace" in user_text.lower() else "add_activity",
                "activity_title": entities.modification_instruction or self._extract_activity_subject(user_text),
                "activity_description": f"Customized activity based on request: '{user_text}'.",
                "activity_cost": 30.0,
                "existing_itinerary": existing_itin,
            }))

        # Always trigger itinerary creation if a destination is identified (or in trip planning)
        if destination and not any(call[0] == "itinerary_planner" for call in planned_calls):
            planned_calls.append(("weather", {"city": destination, "days": duration}))
            planned_calls.append(("destination_search", {"destination": destination, "interests": []}))
            planned_calls.append(("hotel_search", {"city": destination, "nights": duration, "guests": entities.traveler_count or 2}))
            if origin:
                planned_calls.append(("flight_search", {"origin": origin, "destination": destination, "passengers": entities.traveler_count or 1}))
            planned_calls.append(("itinerary_planner", {
                "action": "create",
                "destination": destination,
                "total_days": duration,
                "total_budget": budget,
                "currency": currency,
            }))

        # Execute planned tool calls
        tool_call_schemas: List[ToolCallSchema] = []
        tool_result_schemas: List[ToolResultSchema] = []
        tool_data_map: Dict[str, Any] = {}

        if not planned_calls:
            return tool_call_schemas, tool_result_schemas, tool_data_map

        async def _exec_single(tool_name: str, args: Dict[str, Any]):
            call_id = f"call_{uuid.uuid4().hex[:8]}"
            t0 = time.perf_counter()
            success = True
            error_msg = None
            data = None

            try:
                data = await self.tool_registry.execute(tool_name, args)
            except Exception as exc:
                success = False
                error_msg = str(exc)
                logger.warning(f"Tool execution failed for {tool_name}: {exc}")

            elapsed_ms = int((time.perf_counter() - t0) * 1000)

            call_schema = ToolCallSchema(id=call_id, name=tool_name, arguments=args)
            result_schema = ToolResultSchema(
                tool_name=tool_name,
                success=success,
                data=data if success else None,
                error=error_msg,
                is_live_data=isinstance(data, dict) and data.get("is_live", False),
                execution_time_ms=elapsed_ms,
            )
            return call_schema, result_schema, tool_name, data

        tasks = [_exec_single(t_name, t_args) for t_name, t_args in planned_calls]
        results = await asyncio.gather(*tasks, return_exceptions=False)

        for call_schema, result_schema, tool_name, data in results:
            tool_call_schemas.append(call_schema)
            tool_result_schemas.append(result_schema)
            if data is not None:
                tool_data_map[tool_name] = data

        return tool_call_schemas, tool_result_schemas, tool_data_map

    def _build_prompt_messages(
        self,
        user_text: str,
        intent_res: IntentClassificationResult,
        history: List[Dict[str, Any]],
        trip_context: Optional[Dict[str, Any]] = None,
        tool_data_map: Optional[Dict[str, Any]] = None,
    ) -> List[LLMMessage]:
        """
        Assembles system prompt with active context and injected tool execution facts.
        """
        system_content = VOYAGER_SYSTEM_PROMPT
        if trip_context:
            system_content += f"\n--- ACTIVE TRIP CONTEXT ---\n{trip_context}"
        if tool_data_map:
            system_content += f"\n--- VERIFIED TOOL OUTPUTS ---\n{tool_data_map}"

        messages: List[LLMMessage] = [
            LLMMessage(role="system", content=system_content)
        ]

        max_turns = settings.MAX_CONVERSATION_HISTORY_TURNS
        recent_history = history[-max_turns:] if len(history) > max_turns else history
        for msg in recent_history:
            role = msg.get("role", "user")
            content = msg.get("content", "")
            if role in ["user", "assistant", "system"]:
                messages.append(LLMMessage(role=role, content=content))

        messages.append(LLMMessage(role="user", content=user_text))
        return messages

    def _resolve_itinerary_payload(
        self,
        intent_res: IntentClassificationResult,
        tool_data_map: Dict[str, Any],
        active_trip_context: Optional[Dict[str, Any]],
    ) -> Optional[ItinerarySchema]:
        """
        Extracts structured ItinerarySchema from itinerary tool results or provisional builder.
        """
        if "itinerary_planner" in tool_data_map:
            raw_itin = tool_data_map["itinerary_planner"]
            try:
                return ItinerarySchema.model_validate(raw_itin)
            except Exception as e:
                logger.warning(f"Failed to validate raw itinerary into schema: {e}")

        if intent_res.intent in [TravelIntent.TRIP_PLANNING, TravelIntent.ITINERARY_CREATE]:
            return self._build_provisional_itinerary(intent_res, active_trip_context)

        return None

    def _derive_spoken_summary(
        self,
        visual_text: str,
        intent_res: IntentClassificationResult,
        tool_data_map: Optional[Dict[str, Any]] = None,
    ) -> str:
        """
        Derives a clean, auditory-optimized spoken script under 40 words without markdown/bullets.
        """
        dest = intent_res.entities.destination or "your destination"
        intent = intent_res.intent

        if tool_data_map and "weather" in tool_data_map:
            w = tool_data_map["weather"]
            temp = w.get("current_temp", 22)
            cond = w.get("current_condition", "Pleasant")
            return f"Expect {cond.lower()} weather in {dest} around {temp:.0f} degrees. I've laid out the details on your screen."

        if tool_data_map and "currency_convert" in tool_data_map:
            c = tool_data_map["currency_convert"]
            return f"{c.get('formatted_string', '')}. I've displayed the exchange rate breakdown for you."

        if intent == TravelIntent.ITINERARY_MODIFY:
            return f"I've updated your schedule for {dest}. Take a look at the revised timeline on your screen."

        if intent in [TravelIntent.TRIP_PLANNING, TravelIntent.ITINERARY_CREATE]:
            days = intent_res.entities.duration_days or 3
            return f"I've designed a {days}-day plan for {dest} tailored to your budget and preferences. Check out the timeline on your display."

        # Fallback extraction from first clean visual text sentence
        clean_lines = [
            l.strip() for l in visual_text.split("\n")
            if l.strip() and not l.startswith(("#", "*", "-", "|", ">"))
        ]
        if clean_lines:
            first_sent = clean_lines[0].replace("**", "").replace("__", "").replace("`", "")
            return first_sent[:180]

        return f"I've updated your travel details for {dest}. Let me know what you'd like to adjust next."

    def _enforce_spoken_brevity(self, text: str, max_words: int = 40) -> str:
        """
        Strictly caps spoken text to maximum words to preserve voice ergonomics.
        """
        cleaned = re.sub(r"[*#`>|_\[\]\(\)]", "", text).strip()
        words = cleaned.split()
        if len(words) > max_words:
            truncated = " ".join(words[:max_words])
            if not truncated.endswith((".", "!", "?")):
                truncated += "."
            return truncated
        return cleaned

    def _build_fallback_visual_content(
        self, intent_res: IntentClassificationResult, tool_data_map: Dict[str, Any]
    ) -> str:
        """
        Generates clean Markdown fallback content when live LLM is unreachable.
        """
        dest = intent_res.entities.destination or "Destination"
        lines = [f"### ✈️ Travel Overview for {dest}"]

        if "weather" in tool_data_map:
            w = tool_data_map["weather"]
            lines.append(f"\n**Weather:** {w.get('current_condition', 'Clear')} • {w.get('current_temp')}°C")
        if "hotel_search" in tool_data_map:
            h = tool_data_map["hotel_search"]
            lines.append(f"\n**Accommodations:** Found {h.get('total_accommodations_found', 0)} top-rated stays in {dest}.")
        if "destination_search" in tool_data_map:
            d = tool_data_map["destination_search"]
            lines.append(f"\n**Top Highlights:** {d.get('summary', '')}")

        lines.append(f"\n*Your personalized itinerary is ready for review on the timeline.*")
        return "\n".join(lines)

    def _build_provisional_itinerary(
        self, intent_res: IntentClassificationResult, trip_context: Optional[Dict[str, Any]]
    ) -> ItinerarySchema:
        """
        Constructs a structured fallback itinerary schema.
        """
        dest = (intent_res.entities.destination or (trip_context.get("destination") if trip_context else "Your Destination")).title()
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
            trip_id=str(uuid.uuid4()),
            destination=dest,
            total_days=duration,
            currency=curr,
            total_estimated_cost=budget,
            budget_breakdown=breakdown,
            days=days,
            notes=f"Personalized baseline itinerary for {duration} days in {dest}.",
        )

    def _extract_target_day(self, text: str) -> Optional[int]:
        match = re.search(r"day\s*(\d+)", text, re.IGNORECASE)
        if match:
            return int(match.group(1))
        return None

    def _extract_time_slot(self, text: str) -> str:
        lower = text.lower()
        if "morning" in lower or "breakfast" in lower:
            return "Morning"
        if "evening" in lower or "dinner" in lower or "night" in lower:
            return "Evening"
        return "Afternoon"

    def _extract_activity_subject(self, text: str) -> str:
        cleaned = re.sub(r"^(can we|please|swap|change|replace|add|make)\s*", "", text, flags=re.IGNORECASE).strip()
        cleaned = re.sub(r"\s*(on day\s*\d+|in the (morning|afternoon|evening))\s*", " ", cleaned, flags=re.IGNORECASE).strip()
        return cleaned.title() or "Updated Activity"
