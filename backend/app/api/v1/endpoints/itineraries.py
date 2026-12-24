from __future__ import annotations

import re
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.core.database import get_db
from backend.app.schemas.itinerary import ItinerarySchema
from backend.app.services.trip_service import TripService

router = APIRouter(prefix="/itineraries", tags=["Itineraries"])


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
