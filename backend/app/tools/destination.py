from __future__ import annotations

from typing import Any, ClassVar, List, Optional
from pydantic import BaseModel, Field

from backend.app.tools.base import BaseTool
from backend.app.tools.providers.base import BaseTravelProvider
from backend.app.tools.providers.mock import MockTravelProvider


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
        payload = {
            "destination": input_data.destination,
            "interests": input_data.interests or [],
            "language": input_data.language,
        }

        raw_res = await self.provider.request("destination", payload)

        dest_name = input_data.destination.title()
        highlights = raw_res.get("highlights", [])
        neighborhoods = raw_res.get("neighborhoods", ["City Center", "Old Quarter", "Waterfront Arts District"])
        travel_tips = raw_res.get("travel_tips", [
            "Use contactless transit cards for easy metro and bus travel.",
            "Make reservations for signature dining experiences 1-2 weeks in advance.",
            "Most museums offer discounted entry on weekday mornings."
        ])

        structured_attractions = [
            {
                "title": f"Historic {dest_name} Heritage Site",
                "category": "Historic / Culture",
                "estimated_time_hours": 2.0,
                "admission_cost_usd": 15.0,
                "description": f"World-renowned cultural landmark offering architectural marvels and historic exhibitions.",
            },
            {
                "title": f"{dest_name} Central Market & Food Hall",
                "category": "Culinary & Dining",
                "estimated_time_hours": 1.5,
                "admission_cost_usd": 0.0,
                "description": f"Vibrant culinary marketplace with artisan produce, street food stalls, and regional specialties.",
            },
            {
                "title": f"Panoramic Vista & Waterfront Walkway",
                "category": "Scenic / Outdoors",
                "estimated_time_hours": 1.0,
                "admission_cost_usd": 0.0,
                "description": f"Scenic promenade perfect for late afternoon photography and golden hour relaxation.",
            }
        ]

        return {
            "provider": getattr(self.provider, "name", "mock"),
            "destination": dest_name,
            "summary": f"{dest_name} is a premier destination celebrated for its rich history, vibrant dining scene, and walkable districts.",
            "interests_matched": input_data.interests or ["General Highlights"],
            "top_attractions": structured_attractions,
            "neighborhoods": neighborhoods,
            "cultural_tips": travel_tips,
            "best_season": "Spring (April–May) & Autumn (September–November)",
            "is_live": getattr(self.provider, "is_live", False),
        }
