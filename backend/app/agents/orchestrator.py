from __future__ import annotations

import asyncio
import json
import re
import time
import uuid
from typing import Any, AsyncIterator, Dict, List, Optional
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
from backend.app.agents.providers.mock import MockLLMProvider
from backend.app.agents.rag import DestinationKnowledgeEngine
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
from backend.app.services.image_service import enrich_itinerary_images
from backend.app.tools.providers.live import utc_now_iso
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

    def get_provider_info(self) -> Dict[str, Any]:
        is_live = not isinstance(self.provider, MockLLMProvider)
        return {
            "provider_name": self.provider.__class__.__name__,
            "model_name": getattr(self.provider, "model", "unknown"),
            "is_live_llm": is_live,
        }

    def _attach_itinerary_metadata(
        self,
        generated_itinerary: ItinerarySchema,
        tool_results: List[ToolResultSchema],
    ) -> ItinerarySchema:
        sources: List[Dict[str, Any]] = []
        live_count = 0
        for tr in tool_results:
            if tr.success and isinstance(tr.data, dict):
                src_name = tr.data.get("source_name")
                if src_name:
                    v_status = tr.data.get("verification_status") or ("live_verified" if tr.is_live_data else "reference_estimate")
                    if v_status == "live_verified":
                        live_count += 1
                    sources.append({
                        "tool": tr.tool_name,
                        "source_name": src_name,
                        "source_url": tr.data.get("source_url"),
                        "verification_status": v_status,
                        "is_live": bool(tr.is_live_data),
                        "last_updated": tr.data.get("last_updated"),
                    })
        generated_itinerary.data_sources = sources
        generated_itinerary.last_updated = utc_now_iso()
        if sources and live_count == len(sources):
            generated_itinerary.verification_status = "live_verified"
        elif live_count > 0:
            generated_itinerary.verification_status = "mixed"
        else:
            generated_itinerary.verification_status = "reference_estimate"
        return generated_itinerary

    def _build_turn_response(
        self,
        *,
        conv_id: str,
        msg_id: str,
        request: ChatTurnRequest,
        intent_res: IntentClassificationResult,
        visual_content: str,
        spoken_text: str,
        tool_calls: List[ToolCallSchema],
        tool_results: List[ToolResultSchema],
        generated_itinerary: Optional[ItinerarySchema],
        active_trip_context: Optional[Dict[str, Any]],
        used_provider_info: Dict[str, Any],
    ) -> ChatTurnResponse:
        is_switching_destination = bool(
            generated_itinerary
            and intent_res.intent in [TravelIntent.TRIP_PLANNING, TravelIntent.ITINERARY_CREATE]
            and active_trip_context
            and active_trip_context.get("destination")
            and generated_itinerary.destination.strip().lower() != str(active_trip_context["destination"]).strip().lower()
        )
        resolved_trip_id = (
            None
            if is_switching_destination
            else (request.trip_id or (generated_itinerary.trip_id if generated_itinerary else None))
        )
        return ChatTurnResponse(
            conversation_id=conv_id,
            message_id=msg_id,
            role="assistant",
            visual_content=visual_content,
            spoken_text=self._enforce_spoken_brevity(spoken_text),
            tool_calls=tool_calls,
            tool_results=tool_results,
            itinerary=generated_itinerary,
            active_trip_id=resolved_trip_id,
            provider_name=used_provider_info["provider_name"],
            model_name=used_provider_info["model_name"],
            is_live_llm=used_provider_info["is_live_llm"],
        )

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
        used_info = self.get_provider_info()

        logger.info(f"Processing turn for session={conv_id} is_voice={request.is_voice} provider={used_info['provider_name']} text='{user_text[:60]}...'")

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
            spoken_text = llm_response.spoken_text or self._derive_spoken_summary(
                visual_content, intent_res, tool_data_map, prefer_visual=used_info["is_live_llm"]
            )
        except Exception as e:
            logger.error(f"Provider generation failed: {e}", exc_info=True)
            used_info = {"provider_name": "MockLLMProvider", "model_name": "mock-fallback", "is_live_llm": False}
            try:
                mock_provider = MockLLMProvider()
                mock_res = await mock_provider.generate_text(messages)
                visual_content = mock_res.content
                spoken_text = mock_res.spoken_text or self._derive_spoken_summary(visual_content, intent_res, tool_data_map)
            except Exception as mock_err:
                logger.error(f"Mock fallback generation failed: {mock_err}", exc_info=True)
                visual_content = self._build_fallback_visual_content(intent_res, tool_data_map)
                spoken_text = self._derive_spoken_summary(visual_content, intent_res, tool_data_map)

        # 5. Extract or Synthesize Itinerary Schema + Enrich with Location-Matched Images & Provenance
        generated_itinerary = self._resolve_itinerary_payload(
            intent_res=intent_res,
            tool_data_map=tool_data_map,
            active_trip_context=active_trip_context,
        )
        if generated_itinerary is not None:
            try:
                enriched_dict = await enrich_itinerary_images(generated_itinerary.model_dump())
                generated_itinerary = ItinerarySchema.model_validate(enriched_dict)
            except Exception as img_err:
                logger.debug(f"Itinerary image enrichment skipped: {img_err}")
            generated_itinerary = self._attach_itinerary_metadata(generated_itinerary, tool_results)

        return self._build_turn_response(
            conv_id=conv_id,
            msg_id=msg_id,
            request=request,
            intent_res=intent_res,
            visual_content=visual_content,
            spoken_text=spoken_text,
            tool_calls=tool_calls,
            tool_results=tool_results,
            generated_itinerary=generated_itinerary,
            active_trip_context=active_trip_context,
            used_provider_info=used_info,
        )

    async def process_turn_stream(
        self,
        request: ChatTurnRequest,
        conversation_history: Optional[List[Dict[str, Any]]] = None,
        active_trip_context: Optional[Dict[str, Any]] = None,
    ) -> AsyncIterator[Dict[str, Any]]:
        """
        Executes a conversational turn while streaming live text tokens as they arrive
        from Gemini/OpenAI (or chunked demo fallback when offline).
        """
        conv_id = request.conversation_id or str(uuid.uuid4())
        msg_id = str(uuid.uuid4())
        user_text = request.message.strip()
        used_info = self.get_provider_info()

        intent_res: IntentClassificationResult = await IntentClassifier.classify(
            message=user_text,
            context=active_trip_context,
            provider=self.provider,
        )

        tool_calls, tool_results, tool_data_map = await self._dispatch_tools(
            user_text=user_text,
            intent_res=intent_res,
            trip_context=active_trip_context,
        )

        for tc in tool_calls:
            yield {"type": "tool_start", "tool": tc.name, "arguments": tc.arguments}
        for tr in tool_results:
            yield {"type": "tool_end", "tool": tr.tool_name, "success": tr.success}

        messages = self._build_prompt_messages(
            user_text=user_text,
            intent_res=intent_res,
            history=conversation_history or [],
            trip_context=active_trip_context,
            tool_data_map=tool_data_map,
        )

        yield {
            "type": "assistant_stream_start",
            "message_id": msg_id,
            "conversation_id": conv_id,
            **used_info,
        }

        chunks: List[str] = []
        spoken_override: Optional[str] = None
        try:
            async for delta in self.provider.stream_text(messages):
                if delta:
                    chunks.append(delta)
                    yield {"type": "assistant_stream_delta", "message_id": msg_id, "delta": delta}
            visual_content = "".join(chunks).strip()
            if not visual_content:
                raise RuntimeError("Empty streaming response from LLM provider.")
        except Exception as e:
            logger.error(f"Provider streaming failed: {e}", exc_info=True)
            if not chunks:
                used_info = {"provider_name": "MockLLMProvider", "model_name": "mock-fallback", "is_live_llm": False}
                try:
                    mock_res = await MockLLMProvider().generate_text(messages)
                    visual_content = mock_res.content
                    spoken_override = mock_res.spoken_text
                except Exception:
                    visual_content = self._build_fallback_visual_content(intent_res, tool_data_map)
                yield {"type": "assistant_stream_delta", "message_id": msg_id, "delta": visual_content}
            else:
                visual_content = "".join(chunks).strip()

        spoken_text = spoken_override or self._derive_spoken_summary(
            visual_content, intent_res, tool_data_map, prefer_visual=used_info["is_live_llm"]
        )

        generated_itinerary = self._resolve_itinerary_payload(
            intent_res=intent_res,
            tool_data_map=tool_data_map,
            active_trip_context=active_trip_context,
        )
        if generated_itinerary is not None:
            try:
                enriched_dict = await enrich_itinerary_images(generated_itinerary.model_dump())
                generated_itinerary = ItinerarySchema.model_validate(enriched_dict)
            except Exception as img_err:
                logger.debug(f"Itinerary image enrichment skipped: {img_err}")
            generated_itinerary = self._attach_itinerary_metadata(generated_itinerary, tool_results)

        turn_response = self._build_turn_response(
            conv_id=conv_id,
            msg_id=msg_id,
            request=request,
            intent_res=intent_res,
            visual_content=visual_content,
            spoken_text=spoken_text,
            tool_calls=tool_calls,
            tool_results=tool_results,
            generated_itinerary=generated_itinerary,
            active_trip_context=active_trip_context,
            used_provider_info=used_info,
        )
        yield {"type": "final", "response": turn_response}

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
        intent = intent_res.intent
        if intent in [TravelIntent.ITINERARY_UPDATE, TravelIntent.ITINERARY_DELETE, TravelIntent.TRIP_UPDATE] and trip_context and trip_context.get("destination"):
            destination = trip_context["destination"]
        else:
            destination = entities.destination or (trip_context.get("destination") if trip_context else None)

        is_new_destination = bool(
            intent in [TravelIntent.TRIP_PLANNING, TravelIntent.ITINERARY_CREATE]
            and entities.destination
            and trip_context
            and trip_context.get("destination")
            and entities.destination.strip().lower() != str(trip_context["destination"]).strip().lower()
        )
        effective_ctx = None if is_new_destination else trip_context

        origin = entities.origin or (effective_ctx.get("origin") if effective_ctx else None)
        grounded_dest = DestinationKnowledgeEngine.get_grounded_or_inferred(destination) if destination else None
        currency = (
            entities.currency
            or (effective_ctx.get("currency") if effective_ctx else None)
            or (grounded_dest.currency_code if grounded_dest else "USD")
        )
        duration = (
            entities.duration_days
            or (effective_ctx.get("total_days") if effective_ctx else None)
            or (len((effective_ctx.get("itinerary") or {}).get("days") or []) if effective_ctx else None)
            or 3
        )
        traveler_count = entities.traveler_count or 1
        travel_style = entities.travel_style or "balanced"
        if entities.budget_amount:
            budget = entities.budget_amount
        elif effective_ctx and effective_ctx.get("total_budget") and not entities.destination:
            budget = float(effective_ctx["total_budget"])
        elif destination:
            pricing = DestinationKnowledgeEngine.calculate_grounded_pricing(
                destination=destination,
                duration_days=int(duration),
                traveler_count=traveler_count,
                target_currency=currency,
                travel_style=travel_style,
            )
            budget = float(pricing["breakdown"]["total"])
        else:
            budget = 1500.0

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
            from_curr, to_curr = self._extract_currency_pair(user_text, entities.currency)
            amount = entities.budget_amount or self._extract_amount(user_text) or 100.0
            planned_calls.append(("currency_convert", {
                "from_currency": from_curr,
                "to_currency": to_curr,
                "amount": amount,
            }))

        elif intent in [TravelIntent.ITINERARY_UPDATE, TravelIntent.ITINERARY_DELETE, TravelIntent.TRIP_UPDATE]:
            target_day = entities.target_day or self._extract_target_day(user_text) or 1
            slot = self._extract_time_slot(user_text) or "Afternoon"
            existing_itin = trip_context.get("itinerary") if trip_context else None
            lower_text = user_text.lower()
            if intent == TravelIntent.ITINERARY_DELETE or any(w in lower_text for w in ["remove", "delete", "drop", "skip"]):
                mod_type = "remove_activity"
            elif any(w in lower_text for w in ["swap", "change", "replace", "instead"]):
                mod_type = "replace_activity"
            else:
                mod_type = "add_activity"

            planned_calls.append(("itinerary_planner", {
                "action": "modify",
                "destination": destination or "Your Destination",
                "currency": currency,
                "total_days": int(duration),
                "target_day": target_day,
                "slot": slot,
                "modification_type": mod_type,
                "activity_title": entities.modification_instruction or self._extract_activity_subject(user_text),
                "activity_description": f"Customized activity based on request: '{user_text}'.",
                "activity_cost": 30.0,
                "existing_itinerary": existing_itin,
            }))

        # Always trigger RAG search & itinerary creation if a destination is identified (or in trip planning)
        if destination:
            if not any(call[0] == "rag_search" for call in planned_calls):
                planned_calls.append(("rag_search", {
                    "query": destination,
                    "currency": currency,
                    "duration_days": duration,
                    "traveler_count": entities.traveler_count or 1,
                    "travel_style": entities.travel_style or "balanced",
                }))

            if intent in [TravelIntent.TRIP_PLANNING, TravelIntent.ITINERARY_CREATE] and not any(call[0] == "itinerary_planner" for call in planned_calls):
                planned_calls.append(("weather", {"city": destination, "days": duration}))
                planned_calls.append(("destination_search", {"destination": destination, "interests": []}))
                planned_calls.append(("hotel_search", {"city": destination, "nights": duration, "guests": entities.traveler_count or 2, "currency": currency}))
                if origin:
                    planned_calls.append(("flight_search", {"origin": origin, "destination": destination, "passengers": entities.traveler_count or 1}))
                planned_calls.append(("itinerary_planner", {
                    "action": "create",
                    "destination": destination,
                    "total_days": duration,
                    "total_budget": budget,
                    "currency": currency,
                    "travel_style": entities.travel_style or "balanced",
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
            system_content += f"\n--- ACTIVE TRIP CONTEXT ---\n{json.dumps(trip_context, ensure_ascii=False, default=str)}"
        if tool_data_map:
            system_content += f"\n--- VERIFIED TOOL OUTPUTS ---\n{json.dumps(tool_data_map, ensure_ascii=False, default=str)}"

        max_turns = settings.MAX_CONVERSATION_HISTORY_TURNS
        if len(history) > max_turns:
            older_turns = history[:-max_turns]
            older_user_notes = [
                f"- {str(m.get('content', '')).strip()[:160]}"
                for m in older_turns
                if m.get("role") == "user" and str(m.get("content", "")).strip()
            ][-8:]
            if older_user_notes:
                system_content += "\n--- EARLIER CONVERSATION MEMORY ---\n" + "\n".join(older_user_notes)
            recent_history = history[-max_turns:]
        else:
            recent_history = history

        messages: List[LLMMessage] = [
            LLMMessage(role="system", content=system_content)
        ]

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
        prefer_visual: bool = False,
    ) -> str:
        """
        Derives a clean, auditory-optimized spoken script under 40 words without markdown/bullets.
        When prefer_visual=True (live Gemini/OpenAI reply), summarizes the actual LLM answer first.
        """
        if prefer_visual and visual_text:
            clean_lines = [
                re.sub(r"[*#`>|_\[\]()]", "", l).strip()
                for l in visual_text.split("\n")
                if l.strip() and not l.strip().startswith(("#", "|", "```", "*", "-"))
            ]
            if not clean_lines:
                clean_lines = [
                    re.sub(r"[*#`>|_\[\]()]", "", l).strip()
                    for l in visual_text.split("\n")
                    if l.strip() and not l.strip().startswith(("#", "|", "```"))
                ]
            if clean_lines:
                # Join first couple short lines into a natural spoken sentence
                spoken = clean_lines[0]
                if len(spoken.split()) < 8 and len(clean_lines) > 1:
                    spoken = f"{spoken}. {clean_lines[1]}"
                return spoken[:240]

        dest = intent_res.entities.destination or "your destination"
        intent = intent_res.intent

        if intent == TravelIntent.GENERAL_TRAVEL_QUERY:
            return "Welcome to Voyager AI. Where would you like to travel next?"

        if intent == TravelIntent.WEATHER_QUERY and tool_data_map and "weather" in tool_data_map:
            w = tool_data_map["weather"]
            temp = w.get("current_temp", 22)
            cond = w.get("current_condition", "Pleasant")
            return f"Expect {cond.lower()} weather in {dest} around {temp:.0f} degrees. I've laid out the details on your screen."

        if intent == TravelIntent.CURRENCY_QUERY and tool_data_map and "currency_convert" in tool_data_map:
            c = tool_data_map["currency_convert"]
            return f"{c.get('formatted_string', '')}. I've displayed the exchange rate breakdown for you."

        if intent in [TravelIntent.ITINERARY_MODIFY, TravelIntent.ITINERARY_UPDATE, TravelIntent.ITINERARY_DELETE, TravelIntent.TRIP_UPDATE]:
            return f"I've updated your schedule for {dest}. Take a look at the revised timeline on your screen."

        if intent in [TravelIntent.TRIP_PLANNING, TravelIntent.ITINERARY_CREATE]:
            days = intent_res.entities.duration_days or 3
            return f"I've designed a {days}-day plan for {dest} tailored to your budget and preferences. Check out the timeline on your display."

        # Prefer first clean line from the actual generated visual answer before falling back to weather
        clean_lines = [
            l.strip() for l in visual_text.split("\n")
            if l.strip() and not l.startswith(("#", "*", "-", "|", ">"))
        ]
        if clean_lines:
            first_sent = clean_lines[0].replace("**", "").replace("__", "").replace("`", "")
            return first_sent[:180]

        if tool_data_map and "weather" in tool_data_map:
            w = tool_data_map["weather"]
            temp = w.get("current_temp", 22)
            cond = w.get("current_condition", "Pleasant")
            return f"Expect {cond.lower()} weather in {dest} around {temp:.0f} degrees. I've laid out the details on your screen."

        if tool_data_map and "currency_convert" in tool_data_map:
            c = tool_data_map["currency_convert"]
            return f"{c.get('formatted_string', '')}. I've displayed the exchange rate breakdown for you."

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
        if intent_res.intent == TravelIntent.GENERAL_TRAVEL_QUERY:
            return (
                "👋 **Welcome to Voyager AI!**\n\n"
                "I'm your voice-first AI travel concierge. I can help you with:\n"
                "- 🗺️ **Custom multi-day itineraries** tailored to your budget & pace\n"
                "- ✈️ **Real-time flight comparisons & airline search**\n"
                "- 🏨 **Boutique hotel & resort recommendations**\n"
                "- ☀️ **Live weather forecasts & packing tips**\n"
                "- 💱 **Currency conversions & expense breakdowns**\n\n"
                "*Where are you dreaming of traveling next?*"
            )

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
        Constructs a structured grounded itinerary schema.
        """
        dest = (intent_res.entities.destination or (trip_context.get("destination") if trip_context else "Your Destination")).title()
        duration = intent_res.entities.duration_days or ((trip_context.get("total_days") or trip_context.get("duration_days")) if trip_context else 3) or 3
        grounded_preview = DestinationKnowledgeEngine.get_grounded_or_inferred(dest)
        curr = (
            intent_res.entities.currency
            or (trip_context.get("currency") if trip_context else None)
            or grounded_preview.currency_code
        )
        
        # Grounded pricing calculation
        pricing = DestinationKnowledgeEngine.calculate_grounded_pricing(
            destination=dest,
            duration_days=duration,
            traveler_count=intent_res.entities.traveler_count or 1,
            target_currency=curr,
            travel_style=intent_res.entities.travel_style or "balanced",
        )
        grounded_breakdown = pricing["breakdown"]
        
        if intent_res.entities.budget_amount:
            total_cost = intent_res.entities.budget_amount
            scale = total_cost / max(1.0, grounded_breakdown["total"])
            breakdown = BudgetBreakdownSchema(
                accommodation=round(grounded_breakdown["accommodation"] * scale, 2),
                flights_and_transit=round(grounded_breakdown["flights_and_transit"] * scale, 2),
                dining_and_food=round(grounded_breakdown["dining_and_food"] * scale, 2),
                activities_and_tickets=round(grounded_breakdown["activities_and_tickets"] * scale, 2),
                emergency_buffer=round(grounded_breakdown["emergency_buffer"] * scale, 2),
                total=total_cost,
            )
        else:
            total_cost = grounded_breakdown["total"]
            breakdown = BudgetBreakdownSchema(
                accommodation=grounded_breakdown["accommodation"],
                flights_and_transit=grounded_breakdown["flights_and_transit"],
                dining_and_food=grounded_breakdown["dining_and_food"],
                activities_and_tickets=grounded_breakdown["activities_and_tickets"],
                emergency_buffer=grounded_breakdown["emergency_buffer"],
                total=total_cost,
            )

        daily_est = round(total_cost / duration, 2)
        days = []
        for i in range(1, duration + 1):
            days.append(
                DaySchema(
                    day_number=i,
                    theme=f"Exploring {dest} - Day {i}",
                    weather_summary=pricing.get("grounded_intel", {}).get("weather_summary", "☀️ 22°C Clear & Pleasant"),
                    day_estimated_cost=daily_est,
                    activities=[
                        ActivitySchema(
                            time_slot="Morning",
                            start_time="09:00 AM",
                            title=f"Historic Highlights of {dest}",
                            description=f"Morning walking tour around iconic cultural sights in {dest}.",
                            duration_minutes=120,
                            estimated_cost=round(daily_est * 0.35, 2),
                            category="attraction",
                        ),
                        ActivitySchema(
                            time_slot="Afternoon",
                            start_time="01:00 PM",
                            title="Local Culinary Tasting",
                            description="Authentic lunch tasting at popular regional eatery.",
                            duration_minutes=75,
                            estimated_cost=round(daily_est * 0.40, 2),
                            category="dining",
                        ),
                        ActivitySchema(
                            time_slot="Evening",
                            start_time="06:00 PM",
                            title="Sunset View & Leisure Walk",
                            description="Scenic sunset viewpoint and evening promenade.",
                            duration_minutes=90,
                            estimated_cost=round(daily_est * 0.25, 2),
                            category="leisure",
                        ),
                    ],
                )
            )

        return ItinerarySchema(
            trip_id=str(uuid.uuid4()),
            destination=dest,
            total_days=duration,
            currency=curr,
            total_estimated_cost=total_cost,
            budget_breakdown=breakdown,
            days=days,
            notes=f"Grounded itinerary for {duration} days in {dest} ({pricing.get('tier', 'standard').title()} cost tier). Best Season: {pricing.get('grounded_intel', {}).get('best_season', 'Spring/Autumn')}.",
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

    def _extract_currency_pair(self, text: str, default_from: Optional[str] = None) -> tuple[str, str]:
        supported = {"USD", "EUR", "GBP", "JPY", "CAD", "AUD", "INR", "CHF", "SGD"}
        pair_match = re.search(
            r"\b(USD|EUR|GBP|JPY|CAD|AUD|INR|CHF|SGD)\s*(?:to|into|in|->|/)\s*(USD|EUR|GBP|JPY|CAD|AUD|INR|CHF|SGD)\b",
            text,
            re.IGNORECASE,
        )
        if pair_match:
            return pair_match.group(1).upper(), pair_match.group(2).upper()

        found = [c.upper() for c in re.findall(r"\b(USD|EUR|GBP|JPY|CAD|AUD|INR|CHF|SGD)\b", text, re.IGNORECASE)]
        if len(found) >= 2:
            return found[0], found[1]
        from_curr = (found[0] if found else (default_from or "USD")).upper()
        if from_curr not in supported:
            from_curr = "USD"
        to_curr = "EUR" if from_curr == "USD" else "USD"
        return from_curr, to_curr

    def _extract_amount(self, text: str) -> Optional[float]:
        match = re.search(r"\b([\d,]+(?:\.\d+)?)\b", text)
        if match:
            try:
                value = float(match.group(1).replace(",", ""))
                return value if value >= 0.01 else None
            except ValueError:
                return None
        return None
