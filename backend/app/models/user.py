from __future__ import annotations

from typing import TYPE_CHECKING, List, Optional
from sqlalchemy import ForeignKey, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from backend.app.core.database import Base
from backend.app.models.base import TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from backend.app.models.conversation import Conversation
    from backend.app.models.trip import Trip


class User(Base, UUIDMixin, TimestampMixin):
    """
    User entity representing registered or guest travelers.
    """
    __tablename__ = "users"

    email: Mapped[Optional[str]] = mapped_column(String(255), unique=True, index=True, nullable=True)
    phone_number: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    full_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    avatar_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    home_city: Mapped[Optional[str]] = mapped_column(String(100), default="New Delhi", nullable=True)
    hashed_password: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    is_verified: Mapped[bool] = mapped_column(default=False, nullable=False)
    otp_code: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)
    is_guest: Mapped[bool] = mapped_column(default=False, nullable=False)

    # Relationships
    preferences: Mapped[Optional["UserPreferences"]] = relationship(
        "UserPreferences",
        back_populates="user",
        uselist=False,
        lazy="selectin",
        cascade="all, delete-orphan"
    )
    conversations: Mapped[List["Conversation"]] = relationship(
        "Conversation",
        back_populates="user",
        lazy="selectin",
        cascade="all, delete-orphan"
    )
    trips: Mapped[List["Trip"]] = relationship(
        "Trip",
        back_populates="user",
        lazy="selectin",
        cascade="all, delete-orphan"
    )


class UserPreferences(Base, UUIDMixin, TimestampMixin):
    """
    Long-term user travel preferences and constraints.
    """
    __tablename__ = "user_preferences"

    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False
    )
    home_currency: Mapped[str] = mapped_column(String(10), default="USD", nullable=False)
    default_origin: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    travel_style: Mapped[str] = mapped_column(String(50), default="balanced", nullable=False)  # luxury, budget, adventure, relaxed, balanced
    dietary_restrictions: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    preferences_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)

    # Relationship
    user: Mapped["User"] = relationship("User", back_populates="preferences", lazy="selectin")
