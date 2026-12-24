from __future__ import annotations

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.core.database import get_db
from backend.app.schemas.trip import TripCreate, TripRead, TripUpdate
from backend.app.services.trip_service import TripService

router = APIRouter(prefix="/trips", tags=["Trips"])


@router.post("", response_model=TripRead, status_code=status.HTTP_201_CREATED)
async def create_trip(
    trip_in: TripCreate,
    db: AsyncSession = Depends(get_db),
) -> TripRead:
    """Create a new trip container."""
    trip = await TripService.create_trip(db, trip_in)
    return TripRead.model_validate(trip)


@router.get("", response_model=List[TripRead])
async def list_trips(
    user_id: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
) -> List[TripRead]:
    """List saved trips for a user or session."""
    trips = await TripService.list_user_trips(db, user_id=user_id, limit=limit)
    res = []
    for t in trips:
        trip_read = TripRead.model_validate(t)
        active_it = next((it for it in t.itineraries if it.is_active), None)
        if active_it:
            trip_read.active_itinerary = TripService.map_db_itinerary_to_schema(active_it, trip=t)
        res.append(trip_read)
    return res


@router.get("/{trip_id}", response_model=TripRead)
async def get_trip(
    trip_id: str,
    db: AsyncSession = Depends(get_db),
) -> TripRead:
    """Fetch trip details with active itinerary."""
    trip = await TripService.get_trip(db, trip_id)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    trip_read = TripRead.model_validate(trip)
    active_it = next((it for it in trip.itineraries if it.is_active), None)
    if active_it:
        trip_read.active_itinerary = TripService.map_db_itinerary_to_schema(active_it, trip=trip)
    return trip_read


@router.patch("/{trip_id}", response_model=TripRead)
async def update_trip(
    trip_id: str,
    trip_update: TripUpdate,
    db: AsyncSession = Depends(get_db),
) -> TripRead:
    """Update trip properties (dates, budget, title, status)."""
    updated = await TripService.update_trip(db, trip_id, trip_update)
    if not updated:
        raise HTTPException(status_code=404, detail="Trip not found")
    return TripRead.model_validate(updated)


@router.delete("/{trip_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_trip(
    trip_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Delete a trip and its associated itineraries."""
    success = await TripService.delete_trip(db, trip_id)
    if not success:
        raise HTTPException(status_code=404, detail="Trip not found")
    return None
