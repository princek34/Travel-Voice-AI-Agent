from __future__ import annotations

import uuid
from typing import Any, Dict, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.models.conversation import Conversation, Message
from backend.app.repositories.conversation_repository import ConversationRepository
from backend.app.schemas.conversation import ChatTurnResponse, ConversationCreate, ConversationRead


class ConversationService:
    """
    Service managing multi-turn conversational histories, sessions, and persisted messages.
    """

    @staticmethod
    async def get_or_create(
        db: AsyncSession,
        conversation_id: Optional[str] = None,
        user_id: Optional[str] = None,
        trip_id: Optional[str] = None,
    ) -> Conversation:
        repo = ConversationRepository(db)
        if conversation_id:
            conv = await repo.get_with_messages(conversation_id)
            if conv:
                if trip_id and not conv.active_trip_id:
                    conv.active_trip_id = trip_id
                    await db.flush()
                return conv

        # Create new conversation
        new_id = conversation_id or str(uuid.uuid4())
        conv = Conversation(
            id=new_id,
            user_id=user_id,
            active_trip_id=trip_id,
            title="New Travel Planning Session",
            status="active",
        )
        return await repo.create(conv)

    @staticmethod
    async def get_conversation_history(
        db: AsyncSession,
        conversation_id: str,
        limit: int = 30,
    ) -> List[Dict[str, Any]]:
        repo = ConversationRepository(db)
        conv = await repo.get_with_messages(conversation_id, limit_messages=limit)
        if not conv:
            return []

        history = []
        for msg in conv.messages[-limit:]:
            history.append({
                "role": msg.role,
                "content": msg.content,
                "spoken_text": msg.spoken_text,
                "tool_calls": msg.tool_calls_json,
                "tool_results": msg.tool_results_json,
            })
        return history

    @staticmethod
    async def record_turn(
        db: AsyncSession,
        conversation_id: str,
        user_text: str,
        turn_response: ChatTurnResponse,
    ) -> None:
        repo = ConversationRepository(db)

        # 1. Record User Message
        await repo.add_message(
            conversation_id=conversation_id,
            role="user",
            content=user_text,
        )

        # 2. Record Assistant Response with dual spoken/visual outputs and tool executions
        tool_calls_dict = [tc.model_dump() for tc in turn_response.tool_calls] if turn_response.tool_calls else None
        tool_results_dict = [tr.model_dump() for tr in turn_response.tool_results] if turn_response.tool_results else None

        await repo.add_message(
            conversation_id=conversation_id,
            role="assistant",
            content=turn_response.visual_content,
            spoken_text=turn_response.spoken_text,
            tool_calls=tool_calls_dict,
            tool_results=tool_results_dict,
        )

        # 3. Log individual tool execution traces with matched arguments
        calls = turn_response.tool_calls or []
        for idx, tr in enumerate(turn_response.tool_results):
            params: Dict[str, Any] = {}
            if idx < len(calls) and calls[idx].name == tr.tool_name:
                params = calls[idx].arguments or {}
            else:
                matched_call = next((c for c in calls if c.name == tr.tool_name), None)
                if matched_call:
                    params = matched_call.arguments or {}

            await repo.log_tool_execution(
                conversation_id=conversation_id,
                tool_name=tr.tool_name,
                input_parameters=params,
                output_result=tr.data or {},
                execution_time_ms=tr.execution_time_ms,
                is_success=tr.success,
                error_message=tr.error,
            )

    @staticmethod
    async def list_conversations(
        db: AsyncSession,
        user_id: Optional[str] = None,
        limit: int = 50,
    ) -> List[Conversation]:
        from sqlalchemy import select
        from sqlalchemy.orm import selectinload

        stmt = select(Conversation).options(selectinload(Conversation.messages))
        if user_id:
            stmt = stmt.where(Conversation.user_id == user_id)
        stmt = stmt.order_by(Conversation.updated_at.desc()).limit(limit)
        res = await db.execute(stmt.execution_options(populate_existing=True))
        return list(res.scalars().all())

    @staticmethod
    async def get_conversation(
        db: AsyncSession,
        conversation_id: str,
    ) -> Optional[Conversation]:
        from sqlalchemy import select
        from sqlalchemy.orm import selectinload

        stmt = (
            select(Conversation)
            .where(Conversation.id == conversation_id)
            .options(selectinload(Conversation.messages))
            .execution_options(populate_existing=True)
        )
        res = await db.execute(stmt)
        return res.scalars().first()

    @staticmethod
    async def delete_conversation(
        db: AsyncSession,
        conversation_id: str,
    ) -> bool:
        repo = ConversationRepository(db)
        conv = await repo.get_by_id(conversation_id)
        if not conv:
            return False
        await repo.delete(conv)
        return True

    @staticmethod
    async def maybe_set_title(
        db: AsyncSession,
        conversation: Conversation,
        first_message: str,
    ) -> None:
        if conversation.title in ("New Travel Planning Session", "New Travel Conversation", ""):
            cleaned = " ".join(first_message.strip().split())
            if cleaned:
                conversation.title = cleaned[:57] + ("..." if len(cleaned) > 60 else "")
                await db.flush()
