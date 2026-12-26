from __future__ import annotations

import sys
from pathlib import Path

# Ensure repository root is on sys.path when running directly (e.g. `python backend/app/main.py` or from `backend/`)
_REPO_ROOT = str(Path(__file__).resolve().parents[2])
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)

from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from backend.app.core.config import settings
from backend.app.core.database import engine, init_db
from backend.app.core.logging import logger
from backend.app.api.v1.router import api_v1_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application Lifespan Context Manager.
    Handles startup table initialization and graceful teardown.
    """
    logger.info(f"Starting {settings.APP_NAME} in [{settings.APP_ENV}] mode...")
    
    # Initialize Database Schema
    try:
        await init_db()
    except Exception as e:
        logger.error(f"Startup DB init failed: {e}", exc_info=True)

    yield

    logger.info(f"Shutting down {settings.APP_NAME}...")
    await engine.dispose()


# Create FastAPI App
app = FastAPI(
    title=settings.APP_NAME,
    description="Production-grade Voice-First AI Travel Concierge Platform",
    version="1.0.0",
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
    lifespan=lifespan
)

# Configure CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure Rate Limiting & Security Headers Middleware
from backend.app.core.security import RateLimitMiddleware
app.add_middleware(RateLimitMiddleware, requests_per_minute=settings.RATE_LIMIT_PER_MINUTE if hasattr(settings, "RATE_LIMIT_PER_MINUTE") else 60)

# Global Exception Handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled Exception on {request.method} {request.url.path}: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "error": "InternalServerError",
            "message": "An unexpected server error occurred. Please try again.",
            "path": request.url.path
        }
    )

from backend.app.api.ws.voice_ws import ws_router

# Mount API & WebSocket Routers
app.include_router(api_v1_router, prefix=settings.API_V1_STR)
app.include_router(ws_router)


# Single-link app serving: serve built React PWA (`frontend/dist`) when present
_FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if (_FRONTEND_DIST / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=str(_FRONTEND_DIST / "assets")), name="frontend-assets")


_NO_CACHE_FILES = {"index.html", "sw.js", "manifest.webmanifest"}


@app.get("/", tags=["Root"])
async def root():
    index_file = _FRONTEND_DIST / "index.html"
    if index_file.is_file():
        return FileResponse(str(index_file), headers={"Cache-Control": "no-cache, must-revalidate"})
    return {
        "app": settings.APP_NAME,
        "version": "1.0.0",
        "status": "operational",
        "docs": "/docs" if settings.DEBUG else "disabled in production",
        "api_v1": settings.API_V1_STR
    }


@app.get("/{full_path:path}", include_in_schema=False)
async def serve_spa(full_path: str):
    if full_path.startswith(("api/", "ws/", "docs", "redoc", "openapi.json")):
        return JSONResponse(status_code=404, content={"detail": "Not found"})
    if _FRONTEND_DIST.is_dir():
        candidate = (_FRONTEND_DIST / full_path).resolve()
        try:
            candidate.relative_to(_FRONTEND_DIST.resolve())
        except ValueError:
            return JSONResponse(status_code=404, content={"detail": "Not found"})
        if full_path and candidate.is_file():
            headers = (
                {"Cache-Control": "no-cache, must-revalidate"}
                if candidate.name in _NO_CACHE_FILES
                else None
            )
            return FileResponse(str(candidate), headers=headers)
        index_file = _FRONTEND_DIST / "index.html"
        if index_file.is_file():
            return FileResponse(str(index_file), headers={"Cache-Control": "no-cache, must-revalidate"})
    return JSONResponse(status_code=404, content={"detail": "Not found"})


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "backend.app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
    )
