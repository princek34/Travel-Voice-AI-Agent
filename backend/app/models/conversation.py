from __future__ import annotations

from typing import TYPE_CHECKING, List, Optional
from sqlalchemy import ForeignKey, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from backend.app.core.database import Base
from backend.app.models.base import TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from backend.app.models.user import User
    from backend.app.models.trip import Trip
    from backend.app.models.tool_execution import ToolExecution


class Conversation(Base, UUIDMixin, TimestampMixin):
    """
    Multi-turn conversation session grouping messages and tool traces.
    """
    __tablename__ = "conversations"

    user_id: Mapped[Optional[str]] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    active_trip_id: Mapped[Optional[str]] = mapped_column(
        String(36),
        ForeignKey("trips.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    title: Mapped[str] = mapped_column(String(255), default="New Travel Conversation", nullable=False)
    status: Mapped[str] = mapped_column(String(50), default="active", nullable=False)

    # Relationships
    user: Mapped[Optional["User"]] = relationship("User", back_populates="conversations", lazy="selectin")
    active_trip: Mapped[Optional["Trip"]] = relationship("Trip", foreign_keys=[active_trip_id], lazy="selectin")
    messages: Mapped[List["Message"]] = relationship(
        "Message",
        back_populates="conversation",
        lazy="selectin",
        cascade="all, delete-orphan",
        order_by="Message.created_at"
    )
    tool_executions: Mapped[List["ToolExecution"]] = relationship(
        "ToolExecution",
        back_populates="conversation",
        lazy="selectin",
        cascade="all, delete-orphan"
    )


class Message(Base, UUIDMixin, TimestampMixin):
    """
    Individual conversational message turn (user, assistant, tool, system).
    """
    __tablename__ = "messages"

    conversation_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("conversations.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    role: Mapped[str] = mapped_column(String(50), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    spoken_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    tool_calls_json: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    tool_results_json: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)

    # Relationship
    conversation: Mapped["Conversation"] = relationship("Conversation", back_populates="messages", lazy="selectin")
