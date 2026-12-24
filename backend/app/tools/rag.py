from __future__ import annotations

from typing import Any, ClassVar, Optional
from pydantic import BaseModel, Field

from urllib.parse import quote_plus
from backend.app.tools.base import BaseTool
from backend.app.agents.rag import DestinationKnowledgeEngine
from backend.app.tools.providers.live import build_verification_meta


class RAGSearchInput(BaseModel):
    query: str = Field(..., min_length=2, max_length=200, description="Destination or travel query to retrieve grounded knowledge for")
    currency: str = Field(default="USD", description="Target currency code: USD, EUR, INR, GBP, JPY, CAD, AUD, AED, etc.")
    duration_days: int = Field(default=3, ge=1, le=30, description="Duration of the trip in days")
    traveler_count: int = Field(default=1, ge=1, le=10, description="Number of travelers")
    travel_style: str = Field(default="balanced", description="Travel pace and style: 'budget', 'balanced', 'luxury'")


class RAGSearchTool(BaseTool[RAGSearchInput, dict]):
    """
    RAG Destination Knowledge & Real-world Pricing Retrieval Tool.
    Provides verified location costs for stay, travel fees, food, and attractions.
    """

    name: ClassVar[str] = "rag_search"
    description: ClassVar[str] = (
        "Retrieve grounded real-world travel intelligence, verified cost-of-living estimates, "
        "nightly hotel rates, daily food expenses, local transit fees, top landmarks, and cultural safety guidelines."
    )
    input_model: ClassVar[type[BaseModel]] = RAGSearchInput
    timeout_seconds: ClassVar[float] = 3.0

    async def _run(self, input_data: RAGSearchInput) -> dict[str, Any]:
        pricing_data = DestinationKnowledgeEngine.calculate_grounded_pricing(
            destination=input_data.query,
            duration_days=input_data.duration_days,
            traveler_count=input_data.traveler_count,
            target_currency=input_data.currency,
            travel_style=input_data.travel_style,
        )

        rag_data = DestinationKnowledgeEngine.rag_search(
            query=input_data.query,
            currency=input_data.currency,
        )

        return {
            "query": input_data.query,
            "destination": pricing_data["destination"],
            "currency": input_data.currency.upper(),
            "exchange_rate_from_usd": pricing_data["exchange_rate_from_usd"],
            "cost_tier": pricing_data["tier"],
            "calculated_breakdown": pricing_data["breakdown"],
            "daily_per_person": pricing_data["daily_per_person"],
            "tiers_overview": pricing_data["tiers_overview"],
            "grounded_intel": pricing_data["grounded_intel"],
            "top_attractions": rag_data["attractions"][:4],
            "recommended_hotels": rag_data["hotels"][:3],
            "food_specialties": rag_data["food_specialties"][:3],
            "free_or_langar": rag_data.get("free_or_langar"),
            **build_verification_meta(
                is_live=False,
                verification_status="reference_estimate",
                source_name="Voyager Curated Reference KB (Static Estimate)",
                source_url=f"https://en.wikipedia.org/wiki/Special:Search?search={quote_plus(pricing_data['destination'])}",
                verification_note="Reference cost-of-living and travel guide — verify current prices and schedules locally before booking.",
            ),
        }
