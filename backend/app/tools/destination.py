from __future__ import annotations

from typing import Any, ClassVar, List, Optional
from pydantic import BaseModel, Field

from urllib.parse import quote_plus
from backend.app.tools.base import BaseTool
from backend.app.tools.providers.base import BaseTravelProvider
from backend.app.tools.providers.live import build_verification_meta
from backend.app.tools.providers.mock import MockTravelProvider
from backend.app.agents.rag import DestinationKnowledgeEngine


class DestinationInput(BaseModel):
    destination: str = Field(..., min_length=2, max_length=100, description="City, country, or region name (e.g. 'Kyoto', 'Barcelona')")
    interests: Optional[List[str]] = Field(default=None, description="Travel interests like ['art', 'food', 'architecture', 'nightlife', 'nature']")
    language: str = Field(default="en", description="Target language code")


class DestinationSearchTool(BaseTool[DestinationInput, dict]):
    """
    Search destination metadata, top attractions, cultural norms,
    best neighborhoods, and local travel tips.
    """

    name: ClassVar[str] = "destination_search"
    description: ClassVar[str] = (
        "Explore destination intelligence: top cultural attractions, scenic spots, "
        "vibrant neighborhoods, safety guidelines, and local etiquette."
    )
    input_model: ClassVar[type[BaseModel]] = DestinationInput
    timeout_seconds: ClassVar[float] = 4.0

    def __init__(self, provider: Optional[BaseTravelProvider] = None) -> None:
        self.provider = provider or MockTravelProvider()

    async def _run(self, input_data: DestinationInput) -> dict[str, Any]:
        dest_name = input_data.destination.title()
        
        # Grounded RAG Knowledge retrieval
        grounded = DestinationKnowledgeEngine.get_grounded_or_inferred(dest_name)
        pricing = DestinationKnowledgeEngine.calculate_grounded_pricing(
            destination=dest_name,
            duration_days=3,
            traveler_count=1,
            target_currency=grounded.currency_code or "USD",
        )

        structured_attractions = [
            {
                "title": a.get("title", f"Historic {dest_name} Heritage Site"),
                "category": a.get("category", "Historic / Culture").title(),
                "estimated_time_hours": 2.0,
                "admission_cost_usd": float(a.get("cost_usd", 0.0)),
                "description": a.get("desc", f"Iconic landmark in {dest_name}."),
                "time_slot": a.get("time_slot", "Morning"),
            }
            for a in grounded.must_visit_attractions
        ]

        neighborhoods = [
            f"{a.get('title', dest_name)} Area"
            for a in grounded.must_visit_attractions[:3]
        ] or [f"Central {grounded.name}"]

        travel_tips = [
            grounded.local_transit_tip,
            grounded.cultural_etiquette,
            f"Safety: {grounded.safety_rating}.",
        ]

        return {
            "provider": "grounded_rag_reference",
            "destination": grounded.name,
            "country": grounded.country,
            "region": grounded.region,
            "cost_tier": grounded.cost_profile.tier,
            "currency": grounded.currency_code,
            "daily_per_person": pricing["daily_per_person"],
            "summary": grounded.happiness_quote,
            "interests_matched": input_data.interests or ["Top Highlights", "Culture", "Local Dining"],
            "top_attractions": structured_attractions,
            "recommended_hotels": grounded.recommended_accommodations,
            "food_specialties": grounded.local_food_specialties,
            "free_or_langar": grounded.free_or_langar_offerings,
            "neighborhoods": neighborhoods,
            "cultural_tips": travel_tips,
            "best_season": grounded.best_season,
            "weather_summary": grounded.weather_summary,
            **build_verification_meta(
                is_live=False,
                verification_status="reference_estimate",
                source_name="Voyager Curated Reference KB (Static Estimate)",
                source_url=f"https://en.wikipedia.org/wiki/Special:Search?search={quote_plus(grounded.name)}",
                verification_note="Curated destination guide and cost benchmarks — confirm live opening hours, ticket fees, and timings before visiting.",
            ),
        }
