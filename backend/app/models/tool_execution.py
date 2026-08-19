from __future__ import annotations

from typing import TYPE_CHECKING, Optional
from sqlalchemy import Boolean, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from backend.app.core.database import Base
from backend.app.models.base import TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from backend.app.models.conversation import Conversation


class ToolExecution(Base, UUIDMixin, TimestampMixin):
    """
    Audit log for agent tool invocations, inputs, execution durations, and results.
    """
    __tablename__ = "tool_executions"

    conversation_id: Mapped[Optional[str]] = mapped_column(
        String(36),
        ForeignKey("conversations.id", ondelete="CASCADE"),
        nullable=True,
        index=True
    )
    tool_name: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    input_parameters: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    output_result: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    execution_time_ms: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_success: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationship
    conversation: Mapped[Optional["Conversation"]] = relationship("Conversation", back_populates="tool_executions")
