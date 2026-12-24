import asyncio
import json
import re
from typing import Any, AsyncIterator, Dict, List, Optional, Type, TypeVar
from pydantic import BaseModel

from backend.app.agents.providers.base import (
    BaseLLMProvider,
    LLMFunctionCall,
    LLMMessage,
    LLMResponse,
    ProviderStatus,
)

T = TypeVar("T", bound=BaseModel)


class MockLLMProvider(BaseLLMProvider):
    """
    Grounded Offline LLM Provider.
    Reads verified tool & RAG outputs injected into the system prompt and answers
    the user's actual question accurately without generic copy-paste templates.
    """

    def __init__(
        self,
        model: str = "mock-voyager-v1",
        default_reply: str = "I can help you plan your journey. Where would you like to explore?",
        default_spoken: str = "I can help plan your trip. Where would you like to go?",
        mock_tool_calls: Optional[List[LLMFunctionCall]] = None,
    ):
        super().__init__(model=model, temperature=0.0, max_tokens=1500)
        self.default_reply = default_reply
        self.default_spoken = default_spoken
        self.mock_tool_calls = mock_tool_calls or []
        self.call_history: List[List[LLMMessage]] = []

    @staticmethod
    def _extract_tool_data(system_context: str) -> Dict[str, Any]:
        marker = "--- VERIFIED TOOL OUTPUTS ---"
        if marker not in system_context:
            return {}
        raw = system_context.split(marker, 1)[1].strip()
        try:
            data = json.loads(raw)
            return data if isinstance(data, dict) else {}
        except Exception:
            return {}

    @staticmethod
    def _fmt_money(amount: Any, currency: str) -> str:
        try:
            val = float(amount or 0.0)
            if val <= 0:
                return "Free"
            return f"{currency} {round(val):,}" if val >= 100 else f"{currency} {val:,.2f}"
        except Exception:
            return f"{currency} {amount}"

    @staticmethod
    def _convert_usd(usd_amount: Any, currency: str, rate: float) -> str:
        try:
            val = float(usd_amount or 0.0)
            if val <= 0:
                return "Free"
            converted = val * rate
            return f"{currency} {round(converted):,}" if converted >= 100 else f"{currency} {converted:,.2f}"
        except Exception:
            return "Free"

    async def generate_text(
        self,
        messages: List[LLMMessage],
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> LLMResponse:
        self.call_history.append(messages)

        last_user_msg = ""
        system_context = ""
        for m in reversed(messages):
            if m.role == "user" and not last_user_msg:
                last_user_msg = m.content
            elif m.role == "system" and not system_context:
                system_context = m.content

        tl = last_user_msg.lower().strip()
        tool_data = self._extract_tool_data(system_context)
        rag = tool_data.get("rag_search") or {}
        itin = tool_data.get("itinerary_planner") or {}
        weather = tool_data.get("weather") or {}
        flights = tool_data.get("flight_search") or {}
        hotels_tool = tool_data.get("hotel_search") or {}
        currency_res = tool_data.get("currency_convert") or {}

        pricing = rag.get("pricing_summary") or {}
        breakdown = itin.get("budget_breakdown") or rag.get("calculated_breakdown") or pricing.get("breakdown") or {}
        currency = str(itin.get("currency") or rag.get("currency") or pricing.get("currency") or "USD").upper()
        rate = float(rag.get("exchange_rate_from_usd") or pricing.get("exchange_rate_from_usd") or 1.0)
        intel = rag.get("grounded_intel") or pricing.get("grounded_intel") or {}
        daily_pp = rag.get("daily_per_person") or pricing.get("daily_per_person") or {}
        tiers_ov = rag.get("tiers_overview") or pricing.get("tiers_overview") or {}

        # 1. Pure greetings (skip if the message asks an actionable travel question)
        action_words = ["plan", "trip", "flight", "hotel", "stay", "weather", "forecast", "budget", "cost", "food", "langar", "prasad", "temple", "place", "sight", "attraction", "transit", "auto", "rapido", "convert", "currency", "safety", "best time", "season", "itinerary"]
        if not any(w in tl for w in action_words) and any(
            tl == g or tl.startswith(f"{g} ") or tl.startswith(f"{g},")
            for g in ["hi", "hello", "hey", "good morning", "good evening", "namaste", "hola", "who are you", "help", "what can you do"]
        ):
            reply = (
                "👋 **Welcome to Voyager AI!**\n\n"
                "Ask me anything specific about your trip — for example:\n"
                "- **Itineraries:** *\"Plan a 3-day trip to Varanasi under ₹15,000\"*\n"
                "- **Real budgets:** *\"How much does a 2-day Hajipur or Tokyo trip cost?\"*\n"
                "- **Food & Langar:** *\"Free langar and best local food in Amritsar\"*\n"
                "- **Stays, transit, weather & currency:** Ask directly for any city!"
            )
            spoken = "Hello! I'm Voyager AI. Tell me your destination or question, and I'll give you grounded places, budgets, and plans."
            return LLMResponse(content=reply, spoken_text=spoken, model=self.model, finish_reason="stop")

        # 2. Resolve destination from grounded tool data first, then fallback regex
        dest = itin.get("destination") or rag.get("destination") or weather.get("city") or hotels_tool.get("city") or flights.get("destination")
        if not dest:
            dest_match = re.search(
                r"\b(?:trip to|vacation to|travel to|visit to|flight to|flights to|hotels in|hotel in|weather in|about|visit|explore|plan for|plan a trip to|plan|in|to|for)\s+([a-zA-Z\s]+?)(?:\s+focused|\s+for|\s+under|\s+with|\s+during|\s+and|\s+in|\.|$|\?)",
                last_user_msg,
                re.IGNORECASE,
            )
            if dest_match:
                cand = re.sub(
                    r"\b(me|us|a trip|my trip|the trip|weekend|week|days?|nights?|trip|tour|holiday|please|can you|help)\b",
                    "",
                    dest_match.group(1),
                    flags=re.IGNORECASE,
                ).strip()
                if len(cand) >= 2 and cand.lower() not in ["the", "a", "an", "this", "that"]:
                    dest = cand.title()
        dest_name = dest or "your destination"

        attractions = rag.get("top_attractions") or rag.get("attractions") or []
        rag_hotels = rag.get("recommended_hotels") or rag.get("hotels") or []
        foods = rag.get("food_specialties") or []
        langar = rag.get("free_or_langar")
        best_season = rag.get("best_season") or intel.get("best_season")
        transit_tip = rag.get("transit_guide") or intel.get("local_transit_tip")
        etiquette = rag.get("cultural_etiquette") or intel.get("cultural_etiquette")
        safety = intel.get("safety_rating")
        tier = str(rag.get("cost_tier") or pricing.get("tier") or "").replace("_", " ").title()

        # 3. Currency conversion query (exact tool output)
        if currency_res and any(w in tl for w in ["currency", "convert", "exchange rate", "conversion", " to "]):
            formatted = currency_res.get("formatted_string", "")
            summary = currency_res.get("summary", "")
            is_live = currency_res.get("is_live", False)
            source_note = "Live exchange rate" if is_live else "Baseline reference rate (connect live API key for real-time rates)"
            reply = (
                f"### 💱 Currency Conversion\n\n"
                f"- **Result:** **{formatted}**\n"
                f"- **Rate:** {summary}\n"
                f"- **Source:** {source_note}"
            )
            spoken = f"{formatted}. Note that this uses the {source_note.lower()}."
            return LLMResponse(content=reply, spoken_text=spoken, model=self.model, finish_reason="stop")

        # 4. Weather query (uses actual weather tool output!)
        if any(w in tl for w in ["weather", "temperature", "forecast", "rain", "sunny", "climate", "cold", "hot"]):
            lines = [f"### ☀️ Weather & Season Guide for {dest_name}\n"]
            if weather:
                temp = weather.get("current_temp")
                cond = weather.get("current_condition", "Clear")
                advice = weather.get("travel_advice", "")
                is_live = weather.get("is_live", False)
                lines.append(f"- **Condition:** {cond} ({'Live data' if is_live else 'Estimated sample forecast'})")
                if temp is not None:
                    lines.append(f"- **Temperature:** {temp}°C ({round(float(temp) * 9 / 5 + 32, 1)}°F)")
                if advice:
                    lines.append(f"- **Packing Advice:** {advice}")
            if best_season:
                lines.append(f"- **Best Season to Visit:** {best_season}")
            if intel.get("weather_summary"):
                lines.append(f"- **Typical Climate:** {intel['weather_summary']}")
            if not weather and not best_season:
                lines.append("I don't have a live weather feed connected yet. Configure a live weather provider to fetch real-time forecasts.")
            spoken = (
                f"In {dest_name}, expected conditions are {weather.get('current_condition', 'mild').lower()} around {round(float(weather['current_temp']))} degrees."
                if weather and weather.get("current_temp") is not None
                else f"Best time to visit {dest_name} is {best_season or 'spring and autumn'}."
            )
            return LLMResponse(content="\n".join(lines), spoken_text=spoken, model=self.model, finish_reason="stop")

        # 5. Free Langar / Prasad / Community kitchen query
        if any(w in tl for w in ["langar", "prasad", "mahaprasad", "annakshetra", "annadanam", "free food", "free meal", "bhandara"]):
            if langar:
                reply = (
                    f"### 🍲 Free Langar & Mahaprasad in {dest_name}\n\n"
                    f"- **Name:** **{langar.get('title', 'Community Kitchen')}**\n"
                    f"- **Location:** {langar.get('location', dest_name)}\n"
                    f"- **Serving Timings:** {langar.get('timing', 'Check locally')}\n"
                    f"- **Menu:** {langar.get('menu', 'Vegetarian satvik meal')}\n\n"
                    f"All visitors are welcome."
                )
                spoken = f"In {dest_name}, visit {langar.get('title')} at {langar.get('location')}. Serving hours are {langar.get('timing')}."
            else:
                reply = (
                    f"### 🍲 Free Community Meals in {dest_name}\n\n"
                    f"I don't have a verified 24/7 langar or free annakshetra listed for **{dest_name}**, so I won't guess one.\n"
                )
                if foods:
                    reply += "\n**Affordable local food options instead:**\n"
                    for f in foods[:3]:
                        reply += f"- **{f.get('item')}** ({f.get('meal_type', 'Meal')}) — approx {self._convert_usd(f.get('cost_usd'), currency, rate)}\n"
                spoken = f"I don't have a verified free langar listed for {dest_name}, so I've shown affordable local meal options on your screen."
            return LLMResponse(content=reply, spoken_text=spoken, model=self.model, finish_reason="stop")

        # 6. Local food / dining query
        if any(w in tl for w in ["food", "eat", "dish", "cuisine", "restaurant", "street food", "breakfast", "lunch", "dinner", "thali"]):
            lines = [f"### 🍽️ Local Food Guide for {dest_name}\n"]
            if foods:
                for f in foods:
                    lines.append(f"- **{f.get('item')}** ({f.get('meal_type', 'Local specialty')}) — approx **{self._convert_usd(f.get('cost_usd'), currency, rate)}**")
            if langar:
                lines.append(f"\n**Free Prasad / Langar:** {langar.get('title')} ({langar.get('timing')})")
            daily_food = daily_pp.get("food_daily")
            if daily_food is not None:
                lines.append(f"\n- **Estimated Daily Food Budget:** {self._fmt_money(daily_food, currency)} / person")
            spoken = f"Here are the authentic local food specialties and estimated meal costs for {dest_name} on your screen."
            return LLMResponse(content="\n".join(lines), spoken_text=spoken, model=self.model, finish_reason="stop")

        # 7. Flights query (uses actual flight_search tool output!)
        if any(w in tl for w in ["flight", "flights", "fly", "airline", "airfare", "plane ticket"]):
            lines = [f"### ✈️ Flight Options to {dest_name}\n"]
            opts = flights.get("options") or []
            if opts:
                f_curr = flights.get("currency", currency)
                is_live = flights.get("is_live", False)
                for o in opts[:4]:
                    lines.append(
                        f"- **{o.get('airline')} ({o.get('flight_number')})**: {o.get('origin')} → {o.get('destination')} • "
                        f"{o.get('departure_time')}–{o.get('arrival_time')} • {o.get('stops_description', '')} • **{self._fmt_money(o.get('total_price'), f_curr)}**"
                    )
                if not is_live:
                    lines.append("\n*Note: These are sample/mock fares. Connect a live flight API (e.g., Amadeus) for real-time ticket prices.*")
            else:
                lines.append(f"Please share your **departure city** (e.g., *\"Flights from Delhi to {dest_name}\"*) so I can compare routes.")
            spoken = f"I've listed the flight options for {dest_name} on your screen. Note that live airline fares require an API key."
            return LLMResponse(content="\n".join(lines), spoken_text=spoken, model=self.model, finish_reason="stop")

        # 8. Hotels / Stay query (grounded RAG hotels!)
        if any(w in tl for w in ["hotel", "hotels", "stay", "accommodation", "resort", "hostel", "airbnb", "dharamshala", "ashram", "lodging"]):
            lines = [f"### 🏨 Recommended Stays in {dest_name}\n"]
            if rag_hotels:
                for h in rag_hotels:
                    lines.append(
                        f"- **{h.get('name')}** ({h.get('type', 'Stay')}, {h.get('rating', '4.5')}★) — "
                        f"approx **{self._convert_usd(h.get('price_per_night_usd'), currency, rate)} / night**\n"
                        f"  > {h.get('desc', '')}"
                    )
            elif hotels_tool.get("hotels"):
                h_curr = hotels_tool.get("currency", currency)
                for h in hotels_tool["hotels"][:4]:
                    lines.append(f"- **{h.get('name')}** ({h.get('rating')}★) — {self._fmt_money(h.get('price_per_night'), h_curr)} / night")
            if tier:
                lines.append(f"\n*Cost Tier for {dest_name}: {tier} (approximate reference rates; confirm live availability before booking).*")
            spoken = f"Here are recommended stays in {dest_name} with approximate nightly rates in {currency}."
            return LLMResponse(content="\n".join(lines), spoken_text=spoken, model=self.model, finish_reason="stop")

        # 9. Budget / Cost / Price breakdown query
        if any(w in tl for w in ["budget", "cost", "price", "expense", "how much", "money", "cheap", "expensive"]):
            lines = [f"### 💰 Grounded Budget Breakdown for {dest_name}" + (f" ({tier} Tier)" if tier else "") + "\n"]
            if breakdown:
                lines.append(f"- **🏨 Accommodation:** {self._fmt_money(breakdown.get('accommodation'), currency)}")
                lines.append(f"- **🚆 Local Transit & Transfers:** {self._fmt_money(breakdown.get('flights_and_transit'), currency)}")
                lines.append(f"- **🍽️ Food & Dining:** {self._fmt_money(breakdown.get('dining_and_food'), currency)}")
                lines.append(f"- **🎟️ Sights & Entry Tickets:** {self._fmt_money(breakdown.get('activities_and_tickets'), currency)}")
                if breakdown.get("emergency_buffer"):
                    lines.append(f"- **🛡️ Buffer (5%):** {self._fmt_money(breakdown.get('emergency_buffer'), currency)}")
                lines.append(f"- **Total Estimated Budget:** **{self._fmt_money(breakdown.get('total'), currency)}**")
            if tiers_ov:
                lines.append(
                    f"\n**Style Range:** Budget **{self._fmt_money(tiers_ov.get('budget_total'), currency)}** • "
                    f"Standard **{self._fmt_money(tiers_ov.get('standard_total'), currency)}** • "
                    f"Luxury **{self._fmt_money(tiers_ov.get('luxury_total'), currency)}**"
                )
            spoken = f"The estimated budget for {dest_name} is {self._fmt_money(breakdown.get('total'), currency)}. I've broken down stay, transit, food, and tickets on your screen."
            return LLMResponse(content="\n".join(lines), spoken_text=spoken, model=self.model, finish_reason="stop")

        # 10. Transit / Safety / Etiquette / Best time query
        if any(w in tl for w in ["transit", "transport", "rapido", "auto", "taxi", "metro", "bus", "how to reach", "commute"]):
            lines = [f"### 🚆 Getting Around {dest_name}\n"]
            lines.append(f"- **Local Transit Tip:** {transit_tip or 'Use official city transit passes and licensed ride-hailing apps.'}")
            daily_transit = daily_pp.get("transit_daily")
            if daily_transit is not None:
                lines.append(f"- **Estimated Daily Local Transit:** {self._fmt_money(daily_transit, currency)} / person")
            spoken = f"Here are local transit tips and estimated daily commute costs for {dest_name}."
            return LLMResponse(content="\n".join(lines), spoken_text=spoken, model=self.model, finish_reason="stop")

        if any(w in tl for w in ["safe", "safety", "etiquette", "dress code", "rules", "tip", "tips", "best time", "when to visit", "season"]):
            lines = [f"### 💡 Travel Guide & Safety for {dest_name}\n"]
            if best_season:
                lines.append(f"- **Best Season:** {best_season}")
            if safety:
                lines.append(f"- **Safety:** {safety}")
            if etiquette:
                lines.append(f"- **Cultural Etiquette:** {etiquette}")
            if transit_tip:
                lines.append(f"- **Local Transit:** {transit_tip}")
            spoken = f"Best time to visit {dest_name} is {best_season or 'spring and autumn'}. I've listed safety and etiquette tips on screen."
            return LLMResponse(content="\n".join(lines), spoken_text=spoken, model=self.model, finish_reason="stop")

        # 11. Itinerary modification
        if any(w in tl for w in ["swap", "replace", "change", "modify", "remove", "less hectic", "more relaxed"]) and any(
            s in tl for s in ["day ", "morning", "afternoon", "evening", "lunch", "dinner", "breakfast"]
        ):
            ver = itin.get("version", 2)
            total = self._fmt_money(itin.get("total_estimated_cost"), currency)
            reply = (
                f"### 🔄 Schedule Updated for {dest_name} (v{ver})\n\n"
                f"Your itinerary has been updated on the dashboard and synced to the sidebar.\n"
                f"- **Updated Total Budget:** **{total}**\n"
                f"- **Modified Day:** Day {itin.get('last_modified_day', 'selected')}"
            )
            spoken = f"I've updated your {dest_name} itinerary to version {ver}. Your budget and sidebar are synced."
            return LLMResponse(content=reply, spoken_text=spoken, model=self.model, finish_reason="stop")

        # 12. Places / Attractions / Temples query (without full itinerary)
        if not itin and attractions and any(w in tl for w in ["place", "places", "sight", "sights", "attraction", "temple", "visit", "things to do", "explore", "tell me about", "recommend"]):
            lines = [f"### 🗺️ Top Places to Visit in {dest_name}\n"]
            for a in attractions:
                lines.append(
                    f"- **{a.get('title')}** ({a.get('time_slot', 'Anytime')}, {self._convert_usd(a.get('cost_usd'), currency, rate)})\n"
                    f"  > {a.get('desc', '')}"
                )
            if langar:
                lines.append(f"\n- **Free Langar / Prasad:** {langar.get('title')} ({langar.get('timing')})")
            spoken = f"Here are the top verified sights and entry costs for {dest_name} on your screen."
            return LLMResponse(content="\n".join(lines), spoken_text=spoken, model=self.model, finish_reason="stop")

        # 13. Full Itinerary / Grounded Overview
        days_count = itin.get("total_days") or (int(re.search(r"\b(\d+)\s*(?:day|days)\b", tl).group(1)) if re.search(r"\b(\d+)\s*(?:day|days)\b", tl) else 3)
        total_est = itin.get("total_estimated_cost") or breakdown.get("total")
        lines = [f"### ✈️ {days_count}-Day Grounded Plan for {dest_name}" + (f" ({tier} Tier)" if tier else "") + "\n"]
        if total_est is not None:
            lines.append(f"**Estimated Total Budget:** **{self._fmt_money(total_est, currency)}** (synced to your dashboard & sidebar)\n")

        if attractions:
            lines.append("**Key Places Included:**")
            for a in attractions[:4]:
                lines.append(f"- **{a.get('title')}** ({a.get('time_slot', '')}) — {self._convert_usd(a.get('cost_usd'), currency, rate)}")
            lines.append("")

        if rag_hotels:
            top_hotel = rag_hotels[0]
            lines.append(
                f"**Suggested Stay:** {top_hotel.get('name')} ({top_hotel.get('rating')}★) — "
                f"approx **{self._convert_usd(top_hotel.get('price_per_night_usd'), currency, rate)}/night**"
            )
        if langar:
            lines.append(f"**Free Langar / Prasad:** {langar.get('title')} — {langar.get('timing')} ({langar.get('location')})")
        elif foods:
            top_food = foods[0]
            lines.append(f"**Local Food Must-Try:** {top_food.get('item')} (~{self._convert_usd(top_food.get('cost_usd'), currency, rate)})")
        if transit_tip:
            lines.append(f"**Local Transit:** {transit_tip}")
        if best_season:
            lines.append(f"**Best Season:** {best_season}")

        spoken = (
            f"I've built a {days_count}-day {dest_name} plan with an estimated budget of {self._fmt_money(total_est, currency)}. Your dashboard and sidebar are updated."
            if total_est is not None
            else f"I've built a {days_count}-day plan for {dest_name}. Check your dashboard and sidebar."
        )

        return LLMResponse(
            content="\n".join(lines),
            spoken_text=spoken,
            model=self.model,
            finish_reason="stop",
            usage={"prompt_tokens": 15, "completion_tokens": 45, "total_tokens": 60},
        )

    async def stream_text(
        self,
        messages: List[LLMMessage],
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> AsyncIterator[str]:
        resp = await self.generate_text(messages, temperature=temperature, max_tokens=max_tokens)
        words = resp.content.split(" ")
        chunk_size = 4
        for i in range(0, len(words), chunk_size):
            piece = " ".join(words[i : i + chunk_size])
            if i + chunk_size < len(words):
                piece += " "
            yield piece
            await asyncio.sleep(0.015)

    async def generate_structured(
        self,
        messages: List[LLMMessage],
        response_model: Type[T],
        temperature: Optional[float] = None,
    ) -> T:
        self.call_history.append(messages)

        dummy_data: Dict[str, Any] = {}
        last_msg = messages[-1].content if messages else ""
        for field_name, field_info in response_model.model_fields.items():
            ann_str = str(field_info.annotation).lower()
            is_optional = (not field_info.is_required()) or "optional" in ann_str or "nonetype" in ann_str
            if "destination" in field_name:
                # Never fabricate "Tokyo" for optional entity extraction; keep valid str for required schemas
                dummy_data[field_name] = None if is_optional else "Tokyo"
            elif "duration_days" in field_name:
                day_m = re.search(r"\b(\d+)\s*(?:day|days|night|nights)\b", last_msg, re.IGNORECASE)
                dummy_data[field_name] = int(day_m.group(1)) if day_m else (None if is_optional else 3)
            elif "budget_amount" in field_name:
                dummy_data[field_name] = None if is_optional else 1500.0
            elif "currency" in field_name:
                dummy_data[field_name] = None if is_optional else "USD"
            elif "travel_style" in field_name:
                dummy_data[field_name] = "balanced"
            elif is_optional:
                dummy_data[field_name] = None
            elif "str" in ann_str:
                dummy_data[field_name] = "Travel Overview"
            elif "int" in ann_str:
                dummy_data[field_name] = 1
            elif "float" in ann_str:
                dummy_data[field_name] = 100.0
            elif "bool" in ann_str:
                dummy_data[field_name] = True
            elif "list" in ann_str:
                dummy_data[field_name] = []
            elif "dict" in ann_str:
                dummy_data[field_name] = {}
            else:
                dummy_data[field_name] = None

        return response_model.model_validate(dummy_data)

    async def chat_with_tools(
        self,
        messages: List[LLMMessage],
        tools: Optional[List[Dict[str, Any]]] = None,
        temperature: Optional[float] = None,
    ) -> LLMResponse:
        if self.mock_tool_calls:
            return LLMResponse(
                content="",
                tool_calls=self.mock_tool_calls,
                model=self.model,
                finish_reason="tool_calls",
            )
        last_msg = messages[-1].content.lower() if messages else ""
        if any(k in last_msg for k in ["weather", "temperature", "forecast"]):
            return LLMResponse(
                content="",
                tool_calls=[LLMFunctionCall(id="call_mock_weather_1", name="weather_tool", arguments={"location": "Tokyo"})],
                model=self.model,
                finish_reason="tool_calls",
            )
        return await self.generate_text(messages, temperature=temperature)

    async def check_health(self) -> ProviderStatus:
        return ProviderStatus(
            provider_name="MockLLMProvider",
            model=self.model,
            is_healthy=True,
            latency_ms=1.0,
        )
