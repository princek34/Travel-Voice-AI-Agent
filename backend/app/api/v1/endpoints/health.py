from __future__ import annotations

from datetime import datetime, timezone
import time
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.core.config import settings
from backend.app.core.database import get_db
from backend.app.schemas.health import HealthResponse

router = APIRouter(prefix="/health", tags=["Health & Status"])


@router.get("", response_model=HealthResponse, summary="Application Health Check")
async def check_health(db: AsyncSession = Depends(get_db)) -> HealthResponse:
    """
    Returns general application operational status, environment settings,
    active AI provider, and database connectivity.
    """
    db_status = "connected"
    try:
        await db.execute(text("SELECT 1"))
    except Exception:
        db_status = "disconnected"

    return HealthResponse(
        status="healthy" if db_status == "connected" else "degraded",
        app_name=settings.APP_NAME,
        environment=settings.APP_ENV,
        version="1.0.0",
        database=db_status,
        llm_provider=settings.LLM_PROVIDER,
        mock_mode=settings.TOOLS_MOCK_MODE,
        timestamp=datetime.now(timezone.utc).isoformat()
    )


@router.get("/db", summary="Database Latency Ping")
async def check_db_ping(db: AsyncSession = Depends(get_db)):
    """
    Executes a direct database query and returns the execution latency in milliseconds.
    """
    start_time = time.perf_counter()
    try:
        result = await db.execute(text("SELECT 1"))
        val = result.scalar()
        latency_ms = round((time.perf_counter() - start_time) * 1000, 2)
        return {
            "status": "online",
            "ping_result": val,
            "latency_ms": latency_ms,
            "database_url_driver": settings.DATABASE_URL.split("://")[0]
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database connection failed: {str(e)}"
        )
