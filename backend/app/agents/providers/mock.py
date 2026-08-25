import re
from typing import Any, Dict, List, Optional, Type, TypeVar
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
    Intelligent Dynamic Mock LLM Provider.
    Generates rich, tailored travel plans, highlights, advice, and summaries
    for any destination and query when running offline or without third-party API keys.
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

        tl = last_user_msg.lower()

        # 1. Greetings
        if any(tl == g or tl.startswith(f"{g} ") or tl.startswith(f"{g},") for g in ["hi", "hello", "hey", "good morning", "good evening", "namaste", "hola", "who are you"]):
            reply = (
                "👋 **Welcome to Voyager AI!**\n\n"
                "I'm your voice-first AI travel concierge. I can help you with:\n"
                "- 🗺️ **Custom multi-day itineraries** tailored to your budget & pace\n"
                "- ✈️ **Real-time flight comparisons & airline search**\n"
                "- 🏨 **Boutique hotel & resort recommendations**\n"
                "- ☀️ **Live weather forecasts & packing tips**\n"
                "- 💱 **Currency conversions & expense breakdowns**\n\n"
                "*Where are you dreaming of traveling next?*"
            )
            spoken = "Hello! I'm Voyager AI, your travel concierge. Tell me where you'd like to travel, and I'll build your dream itinerary."
            return LLMResponse(content=reply, spoken_text=spoken, model=self.model, finish_reason="stop")

        # 2. Extract Destination dynamically
        dest = None
        for city in [
            "Varanasi", "Kashi", "Amritsar", "Ayodhya", "Tirupati", "Puri", "Haridwar", "Rishikesh",
            "Shirdi", "Mathura", "Vrindavan", "Kedarnath", "Badrinath", "Ujjain", "Madurai",
            "Rameswaram", "Somnath", "Dwarka", "Vaishno Devi", "Bodh Gaya", "Jaipur", "Udaipur",
            "Tokyo", "Kyoto", "Paris", "Rome", "London", "Goa", "Bali", "Dubai", "Lisbon",
            "Barcelona", "Amsterdam", "New York", "NYC", "Singapore", "Sydney", "Berlin",
            "Manali", "Kerala", "San Francisco", "Bangkok", "Iceland", "Switzerland", "Venice",
            "Florence", "Maldives"
        ]:
            if re.search(rf"\b{re.escape(city.lower())}\b", tl):
                dest = city
                break
        
        if not dest:
            dest_match = re.search(r"\b(?:trip to|vacation to|travel to|visit to|flight to|flights to|hotels in|hotel in|trip in|weather in|about|visit|explore|plan for|plan a trip to|plan|in|to|for)\s+([a-zA-Z\s]+?)(?:\s+focused|\s+for|\s+under|\s+with|\s+during|\s+and|\s+in|\.|$|\?)", last_user_msg, re.IGNORECASE)
            if dest_match:
                cand = dest_match.group(1).strip()
                cand_clean = re.sub(r"\b(me|us|a trip|my trip|the trip|our vacation|a romantic|weekend|week|days?|nights?|trip|tour|holiday|please|can you|help)\b", "", cand, flags=re.IGNORECASE).strip()
                if cand_clean and len(cand_clean) >= 2 and cand_clean.lower() not in ["the", "a", "an", "this", "that"]:
                    dest = cand_clean.title()

        if not dest and len(last_user_msg.split()) <= 4:
            cand = re.sub(r"\b(trip|plan|tour|visit|explore|days?|for|in|to|the|a|an)\b", "", last_user_msg, flags=re.IGNORECASE).strip()
            if cand and len(cand) >= 2 and not cand.isdigit():
                dest = cand.title()

        dest_name = dest or "Your Destination"

        # 3. Weather queries
        if any(w in tl for w in ["weather", "temperature", "forecast", "rain", "sunny", "climate"]):
            reply = (
                f"### ☀️ Weather Forecast for {dest_name}\n\n"
                f"- **Current Condition:** Pleasant & Clear Skies\n"
                f"- **Average Temperature:** 22°C (72°F)\n"
                f"- **Comfort Level:** Ideal for walking tours, outdoor dining, and sightseeing\n"
                f"- **Packing Tip:** Comfortable walking shoes, lightweight layers, and sunglasses."
            )
            spoken = f"Expect pleasant weather in {dest_name} around 22 degrees. Great conditions for exploring!"
            return LLMResponse(content=reply, spoken_text=spoken, model=self.model, finish_reason="stop")

        # 4. Flight queries
        if any(w in tl for w in ["flight", "flights", "fly", "airline", "airfare"]):
            reply = (
                f"### ✈️ Flight Options to {dest_name}\n\n"
                f"- **Direct Flight (Top Pick):** ~$680 round-trip • 7h 20m\n"
                f"- **Budget Economy Option:** ~$490 with 1 brief layover\n"
                f"- **Best Travel Window:** Tuesday & Wednesday departures typically offer 15-20% savings.\n\n"
                f"*Check the interactive itinerary timeline to integrate flight timings.*"
            )
            spoken = f"I've found direct and budget flight routes for {dest_name}. Take a look at the summary on your screen."
            return LLMResponse(content=reply, spoken_text=spoken, model=self.model, finish_reason="stop")

        # 5. Hotel queries
        if any(w in tl for w in ["hotel", "hotels", "stay", "accommodation", "resort", "hostel", "airbnb"]):
            reply = (
                f"### 🏨 Recommended Stays in {dest_name}\n\n"
                f"1. **Boutique Heritage Hotel (Center):** 4.8★ • Free breakfast, walkable to key landmarks\n"
                f"2. **Modern Scenic Retreat:** 4.7★ • Rooftop views & spa facilities\n"
                f"3. **Cozy Budget Stay:** 4.6★ • Excellent transit access & local cafe vibes\n\n"
                f"*Accommodations have been integrated into your trip budget allocation.*"
            )
            spoken = f"Here are the top-rated boutique and central hotel options in {dest_name}."
            return LLMResponse(content=reply, spoken_text=spoken, model=self.model, finish_reason="stop")

        # 6. Currency queries
        if any(w in tl for w in ["currency", "convert", "exchange rate", "inr to usd", "usd to eur"]):
            reply = (
                f"### 💱 Currency & Payment Guide for {dest_name}\n\n"
                f"- **Card Acceptance:** Widely accepted across hotels, transit, and major dining\n"
                f"- **Cash Recommendation:** Keep a modest cash buffer for local street markets and tips\n"
                f"- **ATM Tip:** Choose 'Debit in local currency' at ATMs to avoid dynamic conversion fees."
            )
            spoken = f"Here is the currency conversion and payment guide for {dest_name}."
            return LLMResponse(content=reply, spoken_text=spoken, model=self.model, finish_reason="stop")

        # 7. Itinerary modifications
        if any(w in tl for w in ["swap", "replace", "change", "modify", "remove", "day 1", "day 2", "day 3", "day 4", "afternoon", "evening", "morning"]):
            reply = (
                f"### 🔄 Schedule Updated for {dest_name}\n\n"
                f"I have successfully updated the targeted day schedule on your timeline.\n"
                f"- **Status:** Activity adjusted and budget recalculated\n"
                f"- **Timeline:** Reflected live on the right pane\n\n"
                f"*Feel free to ask for further additions, dinner bookings, or pacing tweaks!*"
            )
            spoken = f"I've updated your schedule for {dest_name}. Check the updated timeline on your screen."
            return LLMResponse(content=reply, spoken_text=spoken, model=self.model, finish_reason="stop")

        # 8. Full Itinerary / Trip Planning (Default)
        days_match = re.search(r"\b(\d+)\s*(?:day|days)\b", tl)
        days = days_match.group(1) if days_match else "3"

        reply = (
            f"### ✈️ {days}-Day Travel Plan for {dest_name}\n\n"
            f"I've created a personalized **{days}-day itinerary** for **{dest_name}** featuring:\n"
            f"- 🏛️ **Historic & Cultural Landmarks:** Curated morning orientation and heritage walks\n"
            f"- 🍽️ **Gastronomy & Local Markets:** Authentic regional tastings and culinary hotspots\n"
            f"- 🌅 **Scenic Sunset Vistas:** Leisurely evening viewpoints and dinner spots\n"
            f"- 💰 **Budget Optimized:** Transparent cost breakdown across stay, flights, dining, and activities.\n\n"
            f"*Explore the day-by-day interactive schedule and timeline on the right pane!*"
        )
        spoken = f"I've designed a {days}-day plan for {dest_name}. Check out your personalized schedule on the screen."

        return LLMResponse(
            content=reply,
            spoken_text=spoken,
            model=self.model,
            finish_reason="stop",
            usage={"prompt_tokens": 15, "completion_tokens": 35, "total_tokens": 50},
        )

    async def generate_structured(
        self,
        messages: List[LLMMessage],
        response_model: Type[T],
        temperature: Optional[float] = None,
    ) -> T:
        self.call_history.append(messages)
        last_msg = messages[-1].content if messages else ""

        dummy_data: Dict[str, Any] = {}
        for field_name, field_info in response_model.model_fields.items():
            ann_str = str(field_info.annotation).lower()
            if "destination" in field_name:
                dummy_data[field_name] = "Tokyo"
            elif "duration_days" in field_name:
                dummy_data[field_name] = 3
            elif "budget_amount" in field_name:
                dummy_data[field_name] = 1500.0
            elif "currency" in field_name:
                dummy_data[field_name] = "USD"
            elif "travel_style" in field_name:
                dummy_data[field_name] = "balanced"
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
        return await self.generate_text(messages, temperature=temperature)

    async def check_health(self) -> ProviderStatus:
        return ProviderStatus(
            provider_name="MockLLMProvider",
            model=self.model,
            is_healthy=True,
            latency_ms=1.0,
        )
