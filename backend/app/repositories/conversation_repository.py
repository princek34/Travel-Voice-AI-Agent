from __future__ import annotations

from typing import List, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from backend.app.models.conversation import Conversation, Message
from backend.app.models.tool_execution import ToolExecution
from backend.app.repositories.base import BaseRepository


class ConversationRepository(BaseRepository[Conversation]):
    """
    Repository for Conversations, Messages, and Tool Execution traces.
    """
    def __init__(self, session: AsyncSession):
        super().__init__(Conversation, session)

    async def get_with_messages(self, conversation_id: str, limit_messages: int = 50) -> Optional[Conversation]:
        stmt = (
            select(Conversation)
            .where(Conversation.id == conversation_id)
            .options(selectinload(Conversation.messages))
        )
        result = await self.session.execute(stmt)
        return result.scalars().first()

    async def add_message(
        self,
        conversation_id: str,
        role: str,
        content: str,
        spoken_text: Optional[str] = None,
        tool_calls: Optional[list] = None,
        tool_results: Optional[list] = None
    ) -> Message:
        message = Message(
            conversation_id=conversation_id,
            role=role,
            content=content,
            spoken_text=spoken_text,
            tool_calls_json=tool_calls,
            tool_results_json=tool_results
        )
        self.session.add(message)
        await self.session.flush()
        await self.session.refresh(message)
        return message

    async def log_tool_execution(
        self,
        conversation_id: Optional[str],
        tool_name: str,
        input_parameters: dict,
        output_result: dict,
        execution_time_ms: int,
        is_success: bool = True,
        error_message: Optional[str] = None
    ) -> ToolExecution:
        log_entry = ToolExecution(
            conversation_id=conversation_id,
            tool_name=tool_name,
            input_parameters=input_parameters,
            output_result=output_result,
            execution_time_ms=execution_time_ms,
            is_success=is_success,
            error_message=error_message
        )
        self.session.add(log_entry)
        await self.session.flush()
        return log_entry
