from __future__ import annotations

from urllib.parse import quote_plus
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from backend.app.agents.rag import DestinationKnowledgeEngine
from backend.app.services import image_service
from backend.app.tools.providers.live import build_verification_meta
from backend.app.tools.registry import get_default_tool_registry
from backend.app.core.logging import logger

router = APIRouter(prefix="/tools", tags=["Tools Execution & Schemas"])
registry = get_default_tool_registry()

# Exposed for existing tests that reset the image cache
_IMAGE_CACHE = image_service._IMAGE_CACHE


class DirectToolExecutionRequest(BaseModel):
    tool_name: str = Field(..., description="Name of registered tool (e.g. 'weather', 'flight_search', 'rag_search')")
    arguments: Dict[str, Any] = Field(default_factory=dict, description="Input parameters")


class DirectToolExecutionResponse(BaseModel):
    tool_name: str
    success: bool
    result: Any


class DestinationKnowledgeRequest(BaseModel):
    destination: str = Field(..., min_length=2, description="City or destination name")
    currency: str = Field(default="USD", description="Currency code (USD, EUR, INR, GBP, JPY, etc.)")
    duration_days: int = Field(default=3, ge=1, le=30, description="Duration in days")
    traveler_count: int = Field(default=1, ge=1, le=10, description="Number of travelers")
    travel_style: str = Field(default="balanced", description="Travel pace: 'budget', 'balanced', 'luxury'")


@router.get("", response_model=List[Dict[str, Any]])
async def list_tool_schemas() -> List[Dict[str, Any]]:
    """List all available travel tools and their JSON parameter schemas."""
    return registry.get_schemas()


@router.post("/execute", response_model=DirectToolExecutionResponse)
async def execute_tool_directly(
    request: DirectToolExecutionRequest,
) -> DirectToolExecutionResponse:
    """Execute a single travel tool directly with parameter validation and timeouts."""
    try:
        data = await registry.execute(request.tool_name, request.arguments)
        return DirectToolExecutionResponse(
            tool_name=request.tool_name,
            success=True,
            result=data,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Tool execution failed: {str(exc)}",
        )


@router.get("/place-image")
async def fetch_dynamic_place_image(
    query: str = Query(..., min_length=2, description="Place or landmark name (e.g. 'Hajipur', 'Ramchaura Mandir', 'Patna')"),
    destination: Optional[str] = Query(None, description="Optional parent destination city"),
) -> Dict[str, Any]:
    """
    Fetch authentic location-matched images via Unsplash API / Pexels API (when keys configured)
    with verified Wikipedia/Wikimedia Commons fallback.
    Never returns an unrelated fallback image (returns image_url=None when no verified match is found).
    """
    return await image_service.resolve_place_image(query=query, destination=destination)


@router.get("/famous-places")
async def fetch_famous_places(
    destination: str = Query(..., min_length=2, description="Destination city (e.g. 'Jaisalmer', 'Jaipur', 'Kyoto')"),
    limit: int = Query(default=6, ge=1, le=10),
) -> Dict[str, Any]:
    """
    Returns the most famous tourist landmarks and cultural highlights (e.g. forts, lakes, desert dunes, folk dance)
    with unique, verified location-matched photos for ANY searched destination.
    """
    places = await image_service.resolve_famous_places(destination=destination, max_items=limit)
    hero = await image_service.resolve_place_image(query=destination, destination=destination)
    return {
        "destination": destination,
        "hero": hero,
        "landmarks": places,
    }


@router.post("/destination-knowledge")
async def get_destination_knowledge(
    request: DestinationKnowledgeRequest,
) -> Dict[str, Any]:
    """Retrieve grounded RAG travel intelligence, place-accurate pricing, and verification provenance."""
    try:
        pricing = DestinationKnowledgeEngine.calculate_grounded_pricing(
            destination=request.destination,
            duration_days=request.duration_days,
            traveler_count=request.traveler_count,
            target_currency=request.currency,
            travel_style=request.travel_style,
        )
        rag_data = DestinationKnowledgeEngine.rag_search(
            query=request.destination,
            currency=request.currency,
        )
        dest_name = pricing["destination"]
        grounded_obj = DestinationKnowledgeEngine.get_grounded_or_inferred(dest_name)
        from backend.app.agents.rag import EXCHANGE_RATES
        fx_rate = EXCHANGE_RATES.get(pricing["currency"].upper(), 1.0)
        cp = grounded_obj.cost_profile
        return {
            "destination": dest_name,
            "currency": pricing["currency"],
            "tier": pricing["tier"],
            "breakdown": pricing["breakdown"],
            "daily_per_person": pricing["daily_per_person"],
            "rapido_transit_rates": pricing.get("rapido_transit_rates"),
            "tiers_overview": pricing["tiers_overview"],
            "stay_overview": {
                "cheapest_per_night": round(cp.hotel_per_night_usd.get("budget", 12.0) * fx_rate, 2),
                "comfort_per_night": round(cp.hotel_per_night_usd.get("standard", 40.0) * fx_rate, 2),
                "luxury_per_night": round(cp.hotel_per_night_usd.get("luxury", 150.0) * fx_rate, 2),
                "local_shraddhalu_search_url": f"https://www.google.com/maps/search/?api=1&query={quote_plus(f'dharamshala guest house pilgrim stay in {dest_name}')}",
            },
            "grounded_intel": pricing["grounded_intel"],
            "attractions": rag_data["attractions"],
            "hotels": rag_data["hotels"],
            "food_specialties": rag_data["food_specialties"],
            "free_or_langar": rag_data.get("free_or_langar"),
            "verification_links": {
                "hotels": f"https://www.booking.com/searchresults.html?ss={quote_plus(dest_name)}",
                "dharamshala": f"https://www.google.com/maps/search/?api=1&query={quote_plus(f'dharamshala pilgrim stay in {dest_name}')}",
                "flights": f"https://www.google.com/travel/flights?q={quote_plus(f'Flights to {dest_name}')}",
                "maps": f"https://www.google.com/maps/search/?api=1&query={quote_plus(dest_name)}",
                "info": f"https://en.wikipedia.org/wiki/Special:Search?search={quote_plus(dest_name)}",
            },
            **build_verification_meta(
                is_live=False,
                verification_status="reference_estimate",
                source_name="Voyager Curated Reference KB (Static Estimate)",
                source_url=f"https://en.wikipedia.org/wiki/Special:Search?search={quote_plus(dest_name)}",
                verification_note="Curated destination guide and indicative costs — click verification links to check live rates, hours, and availability.",
            ),
        }
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to retrieve destination knowledge: {str(exc)}",
        )
