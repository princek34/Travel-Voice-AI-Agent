from __future__ import annotations

from fastapi import APIRouter
from backend.app.api.v1.endpoints import auth, chat, health, itineraries, tools, trips

api_v1_router = APIRouter()

# Mount all endpoint routers
api_v1_router.include_router(health.router)
api_v1_router.include_router(auth.router)
api_v1_router.include_router(chat.router)
api_v1_router.include_router(trips.router)
api_v1_router.include_router(itineraries.router)
api_v1_router.include_router(tools.router)
