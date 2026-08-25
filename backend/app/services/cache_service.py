from __future__ import annotations

import json
import time
from typing import Any, Dict, Optional
from backend.app.core.config import settings
from backend.app.core.logging import logger


class CacheService:
    """
    High-performance caching layer for travel tool results, session state, and exchange rates.
    Supports in-memory TTL caching with seamless fallback to Redis when configured.
    """

    def __init__(self) -> None:
        self._memory_cache: Dict[str, tuple[Any, float]] = {}
        self._redis_client = None

        if settings.REDIS_URL and settings.REDIS_URL != "redis://localhost:6379/0":
            try:
                import redis
                self._redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)
                logger.info("Connected to Redis cache backend.")
            except Exception as e:
                logger.warning(f"Redis initialization failed ({e}), using in-memory cache.")

    async def get(self, key: str) -> Optional[Any]:
        """Fetch cached item by key if not expired."""
        if self._redis_client:
            try:
                val = self._redis_client.get(key)
                if val:
                    return json.loads(val)
            except Exception as e:
                logger.debug(f"Redis get failed: {e}")

        # In-memory cache fallback
        if key in self._memory_cache:
            data, expire_at = self._memory_cache[key]
            if time.time() < expire_at:
                return data
            else:
                del self._memory_cache[key]
        return None

    async def set(self, key: str, value: Any, ttl_seconds: int = 300) -> None:
        """Store item in cache with TTL in seconds."""
        if self._redis_client:
            try:
                self._redis_client.setex(key, ttl_seconds, json.dumps(value))
                return
            except Exception as e:
                logger.debug(f"Redis set failed: {e}")

        # In-memory cache fallback
        expire_at = time.time() + ttl_seconds
        self._memory_cache[key] = (value, expire_at)

    async def delete(self, key: str) -> None:
        """Invalidate a cached key."""
        if self._redis_client:
            try:
                self._redis_client.delete(key)
            except Exception:
                pass
        self._memory_cache.pop(key, None)

    async def clear(self) -> None:
        """Clear all in-memory cached entries."""
        self._memory_cache.clear()


# Global Singleton Instance
cache_service = CacheService()
