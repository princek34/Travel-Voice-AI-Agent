from __future__ import annotations

from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from backend.app.models.user import User, UserPreferences
from backend.app.repositories.base import BaseRepository


class UserRepository(BaseRepository[User]):
    """
    Repository for Users and UserPreferences.
    """
    def __init__(self, session: AsyncSession):
        super().__init__(User, session)

    async def get_by_email(self, email: str) -> Optional[User]:
        stmt = (
            select(User)
            .where(User.email == email)
            .options(selectinload(User.preferences))
        )
        result = await self.session.execute(stmt)
        return result.scalars().first()

    async def get_with_preferences(self, user_id: str) -> Optional[User]:
        stmt = (
            select(User)
            .where(User.id == user_id)
            .options(selectinload(User.preferences))
        )
        result = await self.session.execute(stmt)
        return result.scalars().first()

    async def create_user_with_preferences(
        self,
        email: Optional[str] = None,
        full_name: Optional[str] = None,
        is_guest: bool = False,
        home_currency: str = "USD",
        travel_style: str = "balanced"
    ) -> User:
        user = User(email=email, full_name=full_name, is_guest=is_guest)
        self.session.add(user)
        await self.session.flush()

        pref = UserPreferences(
            user_id=user.id,
            home_currency=home_currency,
            travel_style=travel_style,
            preferences_json={}
        )
        self.session.add(pref)
        await self.session.flush()
        await self.session.refresh(user)
        return user
