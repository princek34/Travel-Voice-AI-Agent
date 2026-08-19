from __future__ import annotations

from datetime import date
from typing import TYPE_CHECKING, List, Optional
from sqlalchemy import Boolean, Date, Float, ForeignKey, Integer, JSON, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from backend.app.core.database import Base
from backend.app.models.base import TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from backend.app.models.user import User


class Trip(Base, UUIDMixin, TimestampMixin):
    """
    High-level trip container representing a planned journey.
    """
    __tablename__ = "trips"

    user_id: Mapped[Optional[str]] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    destination: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    origin: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    start_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    end_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    traveler_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    total_budget: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    currency: Mapped[str] = mapped_column(String(10), default="USD", nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="planning", nullable=False)

    # Relationships
    user: Mapped[Optional["User"]] = relationship("User", back_populates="trips", lazy="selectin")
    itineraries: Mapped[List["Itinerary"]] = relationship(
        "Itinerary",
        back_populates="trip",
        lazy="selectin",
        cascade="all, delete-orphan",
        order_by="Itinerary.version.desc()"
    )


class Itinerary(Base, UUIDMixin, TimestampMixin):
    """
    Versioned travel itinerary containing day-by-day schedules.
    """
    __tablename__ = "itineraries"

    trip_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("trips.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    total_estimated_cost: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    budget_breakdown_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships
    trip: Mapped["Trip"] = relationship("Trip", back_populates="itineraries", lazy="selectin")
    days: Mapped[List["ItineraryDay"]] = relationship(
        "ItineraryDay",
        back_populates="itinerary",
        lazy="selectin",
        cascade="all, delete-orphan",
        order_by="ItineraryDay.day_number"
    )


class ItineraryDay(Base, UUIDMixin, TimestampMixin):
    """
    Single day schedule within an itinerary.
    """
    __tablename__ = "itinerary_days"

    itinerary_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("itineraries.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    day_number: Mapped[int] = mapped_column(Integer, nullable=False)
    date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    theme: Mapped[str] = mapped_column(String(255), nullable=False)
    weather_summary: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    day_estimated_cost: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    # Relationships
    itinerary: Mapped["Itinerary"] = relationship("Itinerary", back_populates="days", lazy="selectin")
    activities: Mapped[List["ItineraryActivity"]] = relationship(
        "ItineraryActivity",
        back_populates="day",
        lazy="selectin",
        cascade="all, delete-orphan",
        order_by="ItineraryActivity.sort_order"
    )


class ItineraryActivity(Base, UUIDMixin, TimestampMixin):
    """
    Individual activity, attraction visit, dining spot, or transit event.
    """
    __tablename__ = "itinerary_activities"

    day_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("itinerary_days.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    time_slot: Mapped[str] = mapped_column(String(50), nullable=False)
    start_time: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    location_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    duration_minutes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    estimated_cost: Mapped[Optional[float]] = mapped_column(Float, default=0.0, nullable=True)
    category: Mapped[str] = mapped_column(String(50), default="attraction", nullable=False)
    is_indoor: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # Relationship
    day: Mapped["ItineraryDay"] = relationship("ItineraryDay", back_populates="activities", lazy="selectin")
