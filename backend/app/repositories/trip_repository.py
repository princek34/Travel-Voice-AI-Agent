from __future__ import annotations

from typing import List, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from backend.app.models.trip import Trip, Itinerary, ItineraryDay, ItineraryActivity
from backend.app.repositories.base import BaseRepository


class TripRepository(BaseRepository[Trip]):
    """
    Repository for Trips and associated nested Itineraries.
    """
    def __init__(self, session: AsyncSession):
        super().__init__(Trip, session)

    async def get_with_itineraries(self, trip_id: str) -> Optional[Trip]:
        stmt = (
            select(Trip)
            .where(Trip.id == trip_id)
            .options(
                selectinload(Trip.itineraries)
                .selectinload(Itinerary.days)
                .selectinload(ItineraryDay.activities)
            )
        )
        result = await self.session.execute(stmt)
        return result.scalars().first()

    async def list_by_user(self, user_id: str, limit: int = 50) -> List[Trip]:
        stmt = (
            select(Trip)
            .where(Trip.user_id == user_id)
            .order_by(Trip.updated_at.desc())
            .limit(limit)
        )
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

    async def create_itinerary_version(
        self,
        trip_id: str,
        days_data: List[dict],
        total_estimated_cost: float = 0.0,
        budget_breakdown: dict = None,
        notes: Optional[str] = None
    ) -> Itinerary:
        # Determine highest version number
        stmt = select(Itinerary.version).where(Itinerary.trip_id == trip_id).order_by(Itinerary.version.desc()).limit(1)
        res = await self.session.execute(stmt)
        latest_ver = res.scalars().first() or 0
        new_version = latest_ver + 1

        # Mark all prior itineraries inactive
        prior_stmt = select(Itinerary).where(Itinerary.trip_id == trip_id)
        prior_res = await self.session.execute(prior_stmt)
        for old_it in prior_res.scalars().all():
            old_it.is_active = False

        # Create new Itinerary
        itinerary = Itinerary(
            trip_id=trip_id,
            version=new_version,
            is_active=True,
            total_estimated_cost=total_estimated_cost,
            budget_breakdown_json=budget_breakdown or {},
            notes=notes
        )
        self.session.add(itinerary)
        await self.session.flush()

        # Add days and activities
        for day_idx, day_info in enumerate(days_data, start=1):
            day = ItineraryDay(
                itinerary_id=itinerary.id,
                day_number=day_info.get("day_number", day_idx),
                date=day_info.get("date"),
                theme=day_info.get("theme", f"Day {day_idx}"),
                weather_summary=day_info.get("weather_summary"),
                day_estimated_cost=day_info.get("day_estimated_cost", 0.0)
            )
            self.session.add(day)
            await self.session.flush()

            for act_idx, act_info in enumerate(day_info.get("activities", []), start=1):
                act = ItineraryActivity(
                    day_id=day.id,
                    time_slot=act_info.get("time_slot", "Morning"),
                    start_time=act_info.get("start_time"),
                    title=act_info.get("title", "Activity"),
                    description=act_info.get("description"),
                    location_name=act_info.get("location_name"),
                    latitude=act_info.get("latitude"),
                    longitude=act_info.get("longitude"),
                    duration_minutes=act_info.get("duration_minutes", 60),
                    estimated_cost=act_info.get("estimated_cost", 0.0),
                    category=act_info.get("category", "attraction"),
                    is_indoor=act_info.get("is_indoor", False),
                    sort_order=act_info.get("sort_order", act_idx)
                )
                self.session.add(act)

        await self.session.flush()
        
        # Load and return with eagerly loaded nested relationships
        fetch_stmt = (
            select(Itinerary)
            .where(Itinerary.id == itinerary.id)
            .options(
                selectinload(Itinerary.days)
                .selectinload(ItineraryDay.activities)
            )
        )
        result = await self.session.execute(fetch_stmt)
        return result.scalars().first()
