from __future__ import annotations

import difflib
from enum import Enum
import re
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field

from backend.app.agents.providers.base import BaseLLMProvider, LLMMessage
from backend.app.agents.prompts import INTENT_EXTRACTION_PROMPT
from backend.app.core.logging import logger


class TravelIntent(str, Enum):
    """
    Supported travel conversational intents.
    """
    GENERAL_TRAVEL_QUERY = "GENERAL_TRAVEL_QUERY"
    DESTINATION_SEARCH = "DESTINATION_SEARCH"
    TRIP_PLANNING = "TRIP_PLANNING"
    FLIGHT_SEARCH = "FLIGHT_SEARCH"
    HOTEL_SEARCH = "HOTEL_SEARCH"
    WEATHER_QUERY = "WEATHER_QUERY"
    CURRENCY_QUERY = "CURRENCY_QUERY"
    MAPS_LOCATION_QUERY = "MAPS_LOCATION_QUERY"
    ITINERARY_CREATE = "ITINERARY_CREATE"
    ITINERARY_UPDATE = "ITINERARY_UPDATE"
    ITINERARY_MODIFY = "ITINERARY_MODIFY"
    ITINERARY_DELETE = "ITINERARY_DELETE"
    TRIP_UPDATE = "TRIP_UPDATE"
    FOLLOW_UP = "FOLLOW_UP"
    CLARIFICATION = "CLARIFICATION"
    UNKNOWN = "UNKNOWN"


class ExtractedEntities(BaseModel):
    """
    Structured entities extracted from conversational user input.
    """
    destination: Optional[str] = Field(default=None, description="Target city/country")
    origin: Optional[str] = Field(default=None, description="Departure origin/airport")
    duration_days: Optional[int] = Field(default=None, description="Number of days")
    start_date: Optional[str] = Field(default=None, description="Start date (YYYY-MM-DD or descriptive)")
    end_date: Optional[str] = Field(default=None, description="End date (YYYY-MM-DD or descriptive)")
    traveler_count: Optional[int] = Field(default=None, description="Number of travelers")
    budget_amount: Optional[float] = Field(default=None, description="Numeric budget figure")
    currency: Optional[str] = Field(default=None, description="Currency code, e.g. USD, EUR, INR, GBP, JPY")
    travel_style: Optional[str] = Field(default=None, description="luxury | budget | relaxed | adventure | culture")
    target_day: Optional[int] = Field(default=None, description="Target day number for itinerary modifications (1-indexed)")
    modification_instruction: Optional[str] = Field(default=None, description="Specific modification description")
    query_text: Optional[str] = Field(default=None, description="Specific query phrase")


class IntentClassificationResult(BaseModel):
    """
    Structured outcome of intent classification and entity parsing.
    """
    intent: TravelIntent = Field(..., description="Classified intent")
    confidence: float = Field(default=1.0, ge=0.0, le=1.0, description="Confidence score")
    entities: ExtractedEntities = Field(default_factory=ExtractedEntities)
    raw_query: str = Field(..., description="Original user prompt")


class IntentClassifier:
    """
    Hybrid Rule-based + LLM Intent Classification and Entity Extraction Engine.
    """

    @staticmethod
    def parse_fast_rules(text: str) -> Optional[IntentClassificationResult]:
        """
        Fast deterministic regex/rule parser for sub-millisecond intent extraction.
        """
        t = text.strip()
        tl = t.lower()
        entities = ExtractedEntities()

        # Popular world and sacred pilgrimage travel destinations list for instant high-accuracy matching
        KNOWN_DESTINATIONS = [
            # Sacred Temple Towns & Pilgrimage Centers
            "Varanasi", "Kashi", "Ayodhya", "Amritsar", "Tirupati", "Tirumala", "Puri",
            "Haridwar", "Rishikesh", "Shirdi", "Mathura", "Vrindavan", "Kedarnath",
            "Badrinath", "Ujjain", "Madurai", "Rameswaram", "Somnath", "Dwarka",
            "Vaishno Devi", "Katra", "Bodh Gaya", "Pushkar", "Hampi", "Konark",
            "Kamakhya", "Gangotri", "Yamunotri", "Mahabalipuram", "Thanjavur", "Tiruvannamalai",
            # Popular Indian & World Destinations
            "Hajipur", "Patna", "Vaishali", "Nalanda", "Rajgir", "Lucknow", "Agra",
            "Shimla", "Darjeeling", "Kashmir", "Srinagar", "Leh", "Ladakh", "Nainital", "Mussoorie",
            "Hyderabad", "Chennai", "Kolkata", "Bengaluru", "Bangalore", "Pune", "Kochi",
            "Mysore", "Ooty", "Coorg", "Munnar", "Alleppey", "Kodaikanal", "Kanyakumari",
            "Jaisalmer", "Jodhpur", "Bikaner", "Khajuraho", "Gwalior", "Bhopal", "Indore",
            "Nashik", "Aurangabad", "Lonavala", "Mahabaleshwar", "Mount Abu",
            "Tokyo", "Kyoto", "Osaka", "Paris", "Nice", "Rome", "Venice", "Florence",
            "London", "Edinburgh", "New York", "NYC", "San Francisco", "Los Angeles",
            "Dubai", "Abu Dhabi", "Goa", "Mumbai", "Delhi", "Jaipur", "Udaipur", "Kerala", "Manali",
            "Bali", "Bangkok", "Phuket", "Singapore", "Lisbon", "Porto", "Barcelona",
            "Madrid", "Amsterdam", "Berlin", "Munich", "Prague", "Vienna", "Zurich",
            "Switzerland", "Iceland", "Reykjavik", "Sydney", "Melbourne", "Auckland",
            "Cairo", "Istanbul", "Athens", "Seoul", "Hawaii", "Maldives", "Rio de Janeiro"
        ]

        # 0. Handle Greetings & General Concierge inquiries (skip if message includes an actionable travel request)
        action_keywords = [
            "plan", "trip", "flight", "flights", "hotel", "hotels", "stay", "weather",
            "forecast", "convert", "currency", "itinerary", "visit", "explore",
            "budget", "cost", "price", "food", "eat", "langar", "prasad", "mahaprasad",
            "temple", "safety", "safe", "best time", "season", "transit", "rapido",
        ]
        has_action = any(re.search(rf"\b{kw}\b", tl) for kw in action_keywords)
        if not has_action and any(tl == g or tl.startswith(f"{g} ") or tl.startswith(f"{g},") for g in ["hi", "hello", "hey", "good morning", "good evening", "namaste", "hola", "help", "who are you", "what can you do"]):
            return IntentClassificationResult(
                intent=TravelIntent.GENERAL_TRAVEL_QUERY,
                confidence=0.98,
                entities=entities,
                raw_query=t
            )

        # 1. Number of days / duration extraction
        day_match = re.search(r"\b(\d+)\s*(?:-| )*(?:day|days|night|nights)\b", tl)
        if day_match:
            entities.duration_days = int(day_match.group(1))
        elif "weekend" in tl:
            entities.duration_days = 2
        elif "week" in tl:
            entities.duration_days = 7

        # 2. Number of travelers
        if any(p in tl for p in ["for two people", "for 2 people", "for two", "for 2 of us", "couple", "romantic getaway", "with my partner"]):
            entities.traveler_count = 2
        elif any(p in tl for p in ["for three people", "for 3 people", "for 3 of us"]):
            entities.traveler_count = 3
        elif any(p in tl for p in ["solo", "for myself", "for one", "for 1 person"]):
            entities.traveler_count = 1
        elif any(p in tl for p in ["family", "with family", "for 4 people", "for 4"]):
            entities.traveler_count = 4
        else:
            traveler_match = re.search(r"\b(\d+)\s*(?:travelers?|people|persons?|guests?)\b", tl)
            if traveler_match:
                entities.traveler_count = int(traveler_match.group(1))

        # 3. Budget & Currency extraction
        sym_match = re.search(r"([\$€£₹])\s*([\d,]+(?:\.\d+)?)", t)
        if sym_match:
            sym = sym_match.group(1)
            entities.budget_amount = float(sym_match.group(2).replace(",", ""))
            if sym == "$":
                entities.currency = "USD"
            elif sym == "€":
                entities.currency = "EUR"
            elif sym == "£":
                entities.currency = "GBP"
            elif sym == "₹":
                entities.currency = "INR"

        if not entities.budget_amount:
            unit_match = re.search(r"\b(?:under|budget of|max|budget)\s*(?:is|of)?\s*([\d,]+(?:\.\d+)?)\s*(rupees|rs|inr|usd|dollars|euros|eur|gbp|pounds|bucks)?\b", tl)
            if unit_match:
                entities.budget_amount = float(unit_match.group(1).replace(",", ""))
                unit = (unit_match.group(2) or "").lower()
                if unit in ["rupees", "rs", "inr"]:
                    entities.currency = "INR"
                elif unit in ["dollars", "usd", "bucks"]:
                    entities.currency = "USD"
                elif unit in ["euros", "eur"]:
                    entities.currency = "EUR"
                elif unit in ["pounds", "gbp"]:
                    entities.currency = "GBP"

        if not entities.currency:
            if "₹" in t or "rupees" in tl or "inr" in tl:
                entities.currency = "INR"
            elif "$" in t or "usd" in tl or "dollars" in tl:
                entities.currency = "USD"
            elif "€" in t or "eur" in tl or "euros" in tl:
                entities.currency = "EUR"
            elif "£" in t or "gbp" in tl or "pounds" in tl:
                entities.currency = "GBP"
            elif "¥" in t or "jpy" in tl or "yen" in tl:
                entities.currency = "JPY"

        # 4. Extract known destination by word boundary
        for city in KNOWN_DESTINATIONS:
            if re.search(rf"\b{re.escape(city.lower())}\b", tl):
                entities.destination = city
                break

        # 5. Extract Origin
        origin_match = re.search(r"\bfrom\s+([a-zA-Z\s]+?)\s+to\b", t, re.IGNORECASE)
        if origin_match:
            entities.origin = origin_match.group(1).strip()

        # Check modification & currency flags before running generic fallback or fuzzy destination matching
        is_currency_query = any(w in tl for w in ["currency", "exchange rate", "convert", "conversion", "usd to eur", "inr to usd"])
        day_mod_match = re.search(r"\b(?:make|change|update|swap|remove|delete|drop|skip|add|replace|move)\b.*?\bday\s*(\d+)\b", tl) or re.search(r"\bday\s*(\d+)\b.*?\b(?:make|change|update|swap|remove|delete|drop|skip|add|replace|move)\b", tl)
        has_mod_keyword = any(w in tl for w in ["less hectic", "more relaxed", "replace afternoon", "swap dinner", "swap lunch", "swap morning", "tea ceremony", "cooking class"]) or (
            any(w in tl for w in ["swap", "replace", "change", "modify", "remove", "delete", "drop", "skip", "add"]) and any(s in tl for s in ["morning", "afternoon", "evening", "lunch", "dinner", "breakfast", "day "])
        )
        is_mod_query = bool(day_mod_match or has_mod_keyword)

        # Typo-tolerant destination match (e.g. "jasilemern" / "jaislmer" -> "Jaisalmer")
        if not entities.destination and not is_currency_query and not is_mod_query:
            city_map = {c.lower(): c for c in KNOWN_DESTINATIONS}
            city_keys = list(city_map.keys())
            skip_words = {
                "about", "where", "which", "there", "their", "hotel", "hotels", "flight", "flights",
                "weather", "budget", "under", "cheap", "luxury", "places", "tourist", "guide", "please",
                "morning", "evening", "afternoon", "dinner", "lunch", "breakfast", "nights", "travel",
                "trip", "visit", "explore", "india", "rajasthan", "bihar", "kerala", "punjab", "uttar",
                "pradesh", "maharashtra", "temple", "mandir", "dharamshala", "langar", "prasad", "family",
                "parents", "couple", "friends", "currency", "convert", "rupees", "dollars", "euros", "pounds",
                "matcha", "ceremony",
            }
            for token in re.findall(r"[a-z]{5,}", tl):
                if token in skip_words:
                    continue
                cutoff = 0.72 if len(token) >= 7 else 0.82
                match = difflib.get_close_matches(token, city_keys, n=1, cutoff=cutoff)
                if match:
                    entities.destination = city_map[match[0]]
                    break

        # 6. Ultra-robust Fallback destination extraction for ANY city/location in the world
        currency_tokens = {"usd", "eur", "gbp", "inr", "jpy", "cad", "aud", "chf", "sgd", "aed", "thb", "idr", "dollars", "euros", "pounds", "rupees", "yen"}
        if not entities.destination and not is_currency_query and not is_mod_query:
            # Pattern A: "to X", "in X", "for X", "visit X", "explore X", "about X"
            dest_patterns = [
                r"\b(?:trip to|vacation to|travel to|visit to|flight to|flights to|hotels in|hotel in|trip in|weather in|about|visit|explore|plan for|plan a trip to|plan)\s+([a-zA-Z\s]+?)(?:\s+focused|\s+for|\s+under|\s+with|\s+during|\s+and|\s+in|\.|$|\?)",
                r"\b(?:in|to)\s+([a-zA-Z\s]+?)(?:\s+for|\s+under|\s+with|\.|$|\?)",
            ]
            for pat in dest_patterns:
                dest_match = re.search(pat, t, re.IGNORECASE)
                if dest_match:
                    cand = dest_match.group(1).strip()
                    # Filter out common stop words
                    cand_clean = re.sub(r"\b(me|us|a trip|my trip|the trip|our vacation|a romantic|weekend|week|days?|nights?|trip|tour|holiday|please|can you|help)\b", "", cand, flags=re.IGNORECASE).strip()
                    if cand_clean and len(cand_clean) >= 2 and cand_clean.lower() not in ({"the", "a", "an", "this", "that"} | currency_tokens):
                        entities.destination = cand_clean.title()
                        break

            # Pattern B: If the message is short (1-4 words) and contains a proper noun/location name
            if not entities.destination and len(t.split()) <= 4:
                cand = re.sub(r"\b(\d+|days?|nights?|trip|plan|tour|visit|explore|for|in|to|the|a|an)\b", "", t, flags=re.IGNORECASE).strip()
                if cand and len(cand) >= 2 and cand.lower() not in currency_tokens:
                    entities.destination = cand.title()

        # 7. Itinerary Modification Intent
        if is_mod_query:
            if day_mod_match:
                entities.target_day = int(day_mod_match.group(1))
            else:
                day_num_match = re.search(r"\bday\s*(\d+)\b", tl)
                if day_num_match:
                    entities.target_day = int(day_num_match.group(1))
            entities.modification_instruction = t
            return IntentClassificationResult(
                intent=TravelIntent.ITINERARY_UPDATE,
                confidence=0.95,
                entities=entities,
                raw_query=t
            )

        # 8. Weather Query Intent
        if any(w in tl for w in ["weather", "temperature", "forecast", "rain", "sunny", "climate"]):
            return IntentClassificationResult(
                intent=TravelIntent.WEATHER_QUERY,
                confidence=0.95,
                entities=entities,
                raw_query=t
            )

        # 9. Flight Search Intent
        if any(w in tl for w in ["flight", "flights", "fly", "airline", "airfare", "plane ticket"]):
            return IntentClassificationResult(
                intent=TravelIntent.FLIGHT_SEARCH,
                confidence=0.95,
                entities=entities,
                raw_query=t
            )

        # 10. Hotel Search Intent
        if any(w in tl for w in ["hotel", "hotels", "stay", "accommodation", "resort", "hostel", "airbnb", "lodging"]):
            return IntentClassificationResult(
                intent=TravelIntent.HOTEL_SEARCH,
                confidence=0.95,
                entities=entities,
                raw_query=t
            )

        # 11. Currency Query Intent
        if any(w in tl for w in ["currency", "exchange rate", "convert", "conversion", "usd to eur", "inr to usd"]):
            return IntentClassificationResult(
                intent=TravelIntent.CURRENCY_QUERY,
                confidence=0.95,
                entities=entities,
                raw_query=t
            )

        # 12. Trip Planning / Itinerary Create Intent
        if any(w in tl for w in ["plan", "itinerary", "trip to", "vacation to", "visit to", "travel to", "explore", "getaway"]):
            intent = TravelIntent.TRIP_PLANNING if entities.duration_days or entities.budget_amount or "plan" in tl or entities.destination else TravelIntent.DESTINATION_SEARCH
            return IntentClassificationResult(
                intent=intent,
                confidence=0.92,
                entities=entities,
                raw_query=t
            )

        # 13. Destination Search / Attractions query
        if any(w in tl for w in ["tell me about", "what to do in", "places in", "attractions in", "best things to do", "attractions", "highlights", "recommend"]):
            return IntentClassificationResult(
                intent=TravelIntent.DESTINATION_SEARCH,
                confidence=0.90,
                entities=entities,
                raw_query=t
            )

        # 14. Follow-up / Clarification
        if any(w == tl or tl.startswith(w) for w in ["yes", "no", "sure", "sounds good", "what else", "also", "and", "next"]):
            return IntentClassificationResult(
                intent=TravelIntent.FOLLOW_UP,
                confidence=0.75,
                entities=entities,
                raw_query=t
            )

        # If a destination was detected anywhere in text, default to TRIP_PLANNING
        if entities.destination:
            return IntentClassificationResult(
                intent=TravelIntent.TRIP_PLANNING,
                confidence=0.85,
                entities=entities,
                raw_query=t
            )

        return None

    @classmethod
    async def classify(
        cls,
        message: str,
        context: Optional[Dict[str, Any]] = None,
        provider: Optional[BaseLLMProvider] = None,
    ) -> IntentClassificationResult:
        """
        Classifies user intent using fast rules with optional LLM fallback.
        """
        fast_result = cls.parse_fast_rules(message)
        if fast_result is not None:
            if context:
                ctx_dest = str(context.get("destination") or "").strip().lower()
                parsed_dest = str(fast_result.entities.destination or "").strip().lower()
                switching_dest = bool(parsed_dest and ctx_dest and parsed_dest != ctx_dest)
                if not fast_result.entities.destination and context.get("destination"):
                    fast_result.entities.destination = context["destination"]
                if not switching_dest and not fast_result.entities.currency and context.get("currency"):
                    fast_result.entities.currency = context["currency"]
            return fast_result

        if provider:
            try:
                system_prompt = INTENT_EXTRACTION_PROMPT
                if context:
                    system_prompt += f"\nActive Conversation Context: {context}"

                messages = [
                    LLMMessage(role="system", content=system_prompt),
                    LLMMessage(role="user", content=message),
                ]
                extracted = await provider.generate_structured(messages, ExtractedEntities)
                
                intent = TravelIntent.GENERAL_TRAVEL_QUERY
                if extracted.destination and extracted.duration_days:
                    intent = TravelIntent.TRIP_PLANNING
                elif extracted.target_day:
                    intent = TravelIntent.ITINERARY_UPDATE

                return IntentClassificationResult(
                    intent=intent,
                    confidence=0.85,
                    entities=extracted,
                    raw_query=message,
                )
            except Exception as e:
                logger.warning(f"LLM intent classification fallback error: {e}")

        return IntentClassificationResult(
            intent=TravelIntent.UNKNOWN,
            confidence=0.3,
            entities=ExtractedEntities(),
            raw_query=message,
        )
