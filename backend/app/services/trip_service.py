from __future__ import annotations

import datetime
import json
import uuid
from typing import Any, Dict, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.models.trip import Trip, Itinerary
from backend.app.repositories.trip_repository import TripRepository
from backend.app.schemas.trip import TripCreate, TripRead, TripUpdate
from backend.app.schemas.itinerary import (
    ActivitySchema,
    BudgetBreakdownSchema,
    DaySchema,
    ItinerarySchema,
)


class TripService:
    """
    Service managing trip life-cycles, multi-day itinerary versioning, and export formats.
    """

    @staticmethod
    async def create_trip(db: AsyncSession, trip_in: TripCreate) -> Trip:
        repo = TripRepository(db)
        trip = Trip(
            user_id=trip_in.user_id,
            title=trip_in.title,
            destination=trip_in.destination,
            origin=trip_in.origin,
            start_date=trip_in.start_date,
            end_date=trip_in.end_date,
            traveler_count=trip_in.traveler_count,
            total_budget=trip_in.total_budget,
            currency=trip_in.currency,
            status="planning",
        )
        return await repo.create(trip)

    @staticmethod
    async def get_trip(db: AsyncSession, trip_id: str) -> Optional[Trip]:
        repo = TripRepository(db)
        return await repo.get_with_itineraries(trip_id)

    @staticmethod
    async def list_user_trips(db: AsyncSession, user_id: Optional[str] = None, limit: int = 50) -> List[Trip]:
        repo = TripRepository(db)
        if user_id:
            return await repo.list_by_user(user_id, limit=limit)
        return await repo.list_all(limit=limit)

    @staticmethod
    async def update_trip(db: AsyncSession, trip_id: str, update_in: TripUpdate) -> Optional[Trip]:
        repo = TripRepository(db)
        trip = await repo.get_by_id(trip_id)
        if not trip:
            return None
        
        update_data = update_in.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(trip, key, value)
        
        await db.flush()
        await db.refresh(trip)
        return trip

    @staticmethod
    async def delete_trip(db: AsyncSession, trip_id: str) -> bool:
        repo = TripRepository(db)
        trip = await repo.get_by_id(trip_id)
        if not trip:
            return False
        await repo.delete(trip)
        return True

    @staticmethod
    async def save_itinerary_version(
        db: AsyncSession,
        trip_id: str,
        itinerary: ItinerarySchema,
    ) -> Itinerary:
        repo = TripRepository(db)
        days_data = [d.model_dump() for d in itinerary.days]
        breakdown_dict = itinerary.budget_breakdown.model_dump() if itinerary.budget_breakdown else {}

        saved_itin = await repo.create_itinerary_version(
            trip_id=trip_id,
            days_data=days_data,
            total_estimated_cost=itinerary.total_estimated_cost,
            budget_breakdown=breakdown_dict,
            notes=itinerary.notes,
        )
        return saved_itin

    @staticmethod
    def map_db_itinerary_to_schema(db_itin: Itinerary, trip: Optional[Trip] = None) -> ItinerarySchema:
        """Converts SQLAlchemy Itinerary model with relations to Pydantic ItinerarySchema."""
        parent_trip = trip or getattr(db_itin, "trip", None)
        destination = parent_trip.destination if parent_trip and parent_trip.destination else "Trip Itinerary"
        currency = parent_trip.currency if parent_trip and parent_trip.currency else "USD"

        days_list = []
        for d in sorted(db_itin.days, key=lambda x: x.day_number):
            acts = []
            for a in sorted(d.activities, key=lambda x: x.sort_order):
                acts.append(
                    ActivitySchema(
                        id=str(a.id),
                        time_slot=a.time_slot,
                        start_time=a.start_time,
                        title=a.title,
                        description=a.description,
                        location_name=a.location_name,
                        latitude=a.latitude,
                        longitude=a.longitude,
                        duration_minutes=a.duration_minutes,
                        estimated_cost=float(a.estimated_cost or 0.0),
                        category=a.category or "attraction",
                        is_indoor=a.is_indoor,
                        sort_order=a.sort_order,
                    )
                )
            days_list.append(
                DaySchema(
                    id=str(d.id),
                    day_number=d.day_number,
                    date=d.date,
                    theme=d.theme,
                    weather_summary=d.weather_summary,
                    day_estimated_cost=float(d.day_estimated_cost or 0.0),
                    activities=acts,
                )
            )

        breakdown = None
        if db_itin.budget_breakdown_json:
            try:
                breakdown = BudgetBreakdownSchema.model_validate(db_itin.budget_breakdown_json)
            except Exception:
                pass

        return ItinerarySchema(
            id=str(db_itin.id),
            trip_id=str(db_itin.trip_id),
            version=db_itin.version,
            destination=destination,
            total_days=len(days_list),
            currency=currency,
            total_estimated_cost=float(db_itin.total_estimated_cost or 0.0),
            budget_breakdown=breakdown,
            days=days_list,
            notes=db_itin.notes,
        )

    @staticmethod
    def export_to_markdown(itinerary: ItinerarySchema) -> str:
        """Exports an ItinerarySchema into clean, printable GitHub Flavored Markdown."""
        lines = [
            f"# ✈️ Itinerary: {itinerary.destination}",
            f"**Total Duration:** {itinerary.total_days} Days  |  **Estimated Total Budget:** {itinerary.currency} {itinerary.total_estimated_cost:,.2f}  |  **Version:** {itinerary.version}\n",
        ]

        if itinerary.budget_breakdown:
            b = itinerary.budget_breakdown
            lines.append("### 💰 Budget Breakdown")
            lines.append(f"- **🏨 Accommodation:** {itinerary.currency} {b.accommodation:,.2f}")
            lines.append(f"- **✈️ Flights & Transit:** {itinerary.currency} {b.flights_and_transit:,.2f}")
            lines.append(f"- **🍽️ Dining & Food:** {itinerary.currency} {b.dining_and_food:,.2f}")
            lines.append(f"- **🎟️ Activities & Admissions:** {itinerary.currency} {b.activities_and_tickets:,.2f}")
            lines.append("")

        for day in itinerary.days:
            lines.append(f"## 📅 Day {day.day_number}: {day.theme}")
            if day.weather_summary:
                lines.append(f"*{day.weather_summary}* • **Est. Day Cost:** {itinerary.currency} {day.day_estimated_cost:,.2f}\n")

            for act in day.activities:
                time_str = f"**[{act.start_time or act.time_slot}]**"
                cost_str = f"({itinerary.currency} {act.estimated_cost:,.2f})" if act.estimated_cost else "(Free)"
                dur_str = f"• {act.duration_minutes} mins" if act.duration_minutes else ""
                lines.append(f"- {time_str} **{act.title}** {cost_str} {dur_str}")
                if act.description:
                    lines.append(f"  > {act.description}")
            lines.append("")

        if itinerary.notes:
            lines.append("### 💡 Concierge Tips & Notes")
            lines.append(f"{itinerary.notes}\n")

        return "\n".join(lines)
