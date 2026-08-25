from __future__ import annotations

import time
from collections import defaultdict
from typing import Dict, List
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

from backend.app.core.config import settings
from backend.app.core.logging import logger


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Token bucket rate limiter per client IP address.
    Protects expensive LLM and tool execution endpoints from runaway costs.
    """

    def __init__(self, app, requests_per_minute: int = 60):
        super().__init__(app)
        self.rpm = requests_per_minute
        self.request_records: Dict[str, List[float]] = defaultdict(list)

    async def dispatch(self, request: Request, call_next):
        # Only rate limit API mutations and LLM chat calls
        if request.url.path.startswith("/api/v1/chat") or request.url.path.startswith("/api/v1/tools/execute"):
            client_ip = request.client.host if request.client else "unknown"
            now = time.time()
            cutoff = now - 60.0

            # Prune old records
            timestamps = [t for t in self.request_records[client_ip] if t > cutoff]
            self.request_records[client_ip] = timestamps

            if len(timestamps) >= self.rpm:
                logger.warning(f"Rate limit exceeded for IP {client_ip} on {request.url.path}")
                return JSONResponse(
                    status_code=429,
                    content={
                        "error": "RateLimitExceeded",
                        "message": "Too many requests. Please slow down and wait a moment before sending another message.",
                    },
                )

            self.request_records[client_ip].append(now)

        response: Response = await call_next(request)

        # Apply security headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"

        return response
