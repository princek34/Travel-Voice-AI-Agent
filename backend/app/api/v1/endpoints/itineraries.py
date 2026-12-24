from __future__ import annotations

import json
import re
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.agents.providers.base import LLMMessage
from backend.app.agents.providers.factory import get_llm_provider
from backend.app.agents.providers.mock import MockLLMProvider
from backend.app.agents.rag import DestinationKnowledgeEngine, EXCHANGE_RATES
from backend.app.core.database import get_db
from backend.app.schemas.itinerary import ItinerarySchema
from backend.app.services.trip_service import TripService

router = APIRouter(prefix="/itineraries", tags=["Itineraries"])


class TripCardNotesRequest(BaseModel):
    destination: str = Field(..., min_length=2)
    total_days: int = Field(default=3, ge=1, le=30)
    currency: str = Field(default="INR")
    total_estimated_cost: float = Field(default=0.0)
    activities_summary: List[str] = Field(default_factory=list)
    user_notes: Optional[str] = None


def _build_fallback_card_notes(req: TripCardNotesRequest) -> Dict[str, Any]:
    grounded = DestinationKnowledgeEngine.get_grounded_or_inferred(req.destination)
    fx = EXCHANGE_RATES.get(req.currency.upper(), 1.0)
    cp = grounded.cost_profile
    cheapest = round(cp.hotel_per_night_usd.get("budget", 10.0) * fx)
    comfort = round(cp.hotel_per_night_usd.get("standard", 40.0) * fx)
    luxury = round(cp.hotel_per_night_usd.get("luxury", 140.0) * fx)

    langar_tip = (
        f"Free community meal available: {grounded.free_or_langar_offerings['title']} ({grounded.free_or_langar_offerings['timing']})."
        if grounded.free_or_langar_offerings
        else f"Choose local family eateries and Shraddhalu/budget guest houses (~{req.currency} {cheapest:,}/night) to save big."
    )
    return {
        "destination": grounded.name,
        "tagline": grounded.happiness_quote[:110],
        "quick_tips": [
            grounded.local_transit_tip,
            grounded.cultural_etiquette,
            f"Safety: {grounded.safety_rating}",
            "Keep digital + printed copies of ID and booking confirmations.",
        ],
        "packing_checklist": [
            "Valid Govt ID / Passport & tickets",
            "Comfortable walking shoes / sandals",
            "Weather-appropriate clothing & scarf",
            "Reusable water bottle & power bank",
            "Basic medicines & sunscreen",
        ],
        "budget_saver_tip": langar_tip,
        "best_time_note": f"{grounded.best_season} • {grounded.weather_summary}",
        "stay_summary": {
            "cheapest": f"{req.currency} {cheapest:,}/night (Dharamshala / Budget)",
            "comfort": f"{req.currency} {comfort:,}/night (Comfort / Family)",
            "luxury": f"{req.currency} {luxury:,}/night (Luxury / 5★)",
        },
        "generated_by": "curated_kb",
    }


@router.post("/export-card-notes")
async def generate_trip_card_notes(req: TripCardNotesRequest) -> Dict[str, Any]:
    """
    Uses Gemini (when configured) to craft crisp, easy-to-scan Canva-card short notes
    (tagline, quick tips, packing checklist, budget saver tip) with zero-cost KB fallback.
    """
    fallback = _build_fallback_card_notes(req)
    provider = get_llm_provider()
    if isinstance(provider, MockLLMProvider):
        return fallback

    prompt = (
        f"Create ultra-concise, easy-to-understand printable travel card notes for a {req.total_days}-day trip to {req.destination} "
        f"(budget approx {req.currency} {req.total_estimated_cost:,.0f}). "
        f"Planned highlights: {', '.join(req.activities_summary[:8]) or req.destination}. "
        f"Extra context: {req.user_notes or 'None'}. "
        "Return ONLY valid JSON with keys: "
        '"tagline" (max 12 words), '
        '"quick_tips" (array of 4 short practical sentences, max 16 words each), '
        '"packing_checklist" (array of 6 short 2-5 word items), '
        '"budget_saver_tip" (1 short tip mentioning budget/pilgrim stays or local food), '
        '"best_time_note" (max 12 words).'
    )
    try:
        resp = await provider.generate_text(
            [LLMMessage(role="user", content=prompt)],
            temperature=0.3,
            max_tokens=500,
        )
        m = re.search(r"\{[\s\S]*\}", resp.content or "")
        if not m:
            return fallback
        parsed = json.loads(m.group(0))
        if not isinstance(parsed, dict):
            return fallback
        return {
            **fallback,
            "tagline": str(parsed.get("tagline") or fallback["tagline"])[:140],
            "quick_tips": [str(x)[:140] for x in (parsed.get("quick_tips") or fallback["quick_tips"])[:5]],
            "packing_checklist": [str(x)[:60] for x in (parsed.get("packing_checklist") or fallback["packing_checklist"])[:6]],
            "budget_saver_tip": str(parsed.get("budget_saver_tip") or fallback["budget_saver_tip"])[:200],
            "best_time_note": str(parsed.get("best_time_note") or fallback["best_time_note"])[:120],
            "generated_by": getattr(provider, "model", "gemini"),
        }
    except Exception:
        return fallback


@router.get("/trip/{trip_id}", response_model=ItinerarySchema)
async def get_active_itinerary(
    trip_id: str,
    db: AsyncSession = Depends(get_db),
) -> ItinerarySchema:
    """Retrieve the currently active structured itinerary for a trip."""
    trip = await TripService.get_trip(db, trip_id)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    active_it = next((it for it in trip.itineraries if it.is_active), None)
    if not active_it:
        raise HTTPException(status_code=404, detail="No active itinerary found for this trip")

    return TripService.map_db_itinerary_to_schema(active_it, trip=trip)


@router.post("/trip/{trip_id}", response_model=ItinerarySchema)
async def save_itinerary_version(
    trip_id: str,
    itinerary_in: ItinerarySchema,
    db: AsyncSession = Depends(get_db),
) -> ItinerarySchema:
    """Save a new version of the itinerary for a trip."""
    trip = await TripService.get_trip(db, trip_id)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    saved = await TripService.save_itinerary_version(db, trip_id, itinerary_in)
    return TripService.map_db_itinerary_to_schema(saved, trip=trip)


@router.post("/trip/{trip_id}/export")
async def export_itinerary(
    trip_id: str,
    format: str = Query(default="markdown", description="'markdown' or 'json'"),
    db: AsyncSession = Depends(get_db),
):
    """Export the active itinerary as formatted Markdown or JSON."""
    trip = await TripService.get_trip(db, trip_id)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    active_it = next((it for it in trip.itineraries if it.is_active), None)
    if not active_it:
        raise HTTPException(status_code=404, detail="No active itinerary found")

    schema_itin = TripService.map_db_itinerary_to_schema(active_it, trip=trip)
    schema_itin.destination = trip.destination

    if format.lower() == "json":
        return schema_itin.model_dump()

    safe_dest = re.sub(r"[^a-z0-9_-]+", "_", trip.destination.lower()).strip("_") or "trip"
    md_content = TripService.export_to_markdown(schema_itin)
    return Response(
        content=md_content,
        media_type="text/markdown",
        headers={"Content-Disposition": f"attachment; filename=itinerary_{safe_dest}_{trip_id[:8]}.md"},
    )
