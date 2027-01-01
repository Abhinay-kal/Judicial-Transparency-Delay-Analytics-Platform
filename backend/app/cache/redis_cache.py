from __future__ import annotations

import json
import os
import time
from dataclasses import dataclass
from typing import Any

try:
    import redis
except Exception:  # pragma: no cover
    redis = None

_REDIS_FAILURE_COOLDOWN_SECONDS = 60.0


@dataclass
class RedisEnvelope:
    payload: Any
    cached_at: float
    fresh_until: float
    stale_until: float


class RedisCache:
    """L2 distributed cache wrapper with graceful degradation and failure cooldown."""

    def __init__(self, redis_url: str | None) -> None:
        skip_redis = os.getenv("SKIP_REDIS_WAIT", "").strip() == "1"
        self._enabled = bool(redis_url and redis is not None and not skip_redis)
        self._disabled_until: float = 0.0
        self._client = None
        if self._enabled:
            try:
                self._client = redis.Redis.from_url(
                    redis_url,
                    decode_responses=True,
                    socket_connect_timeout=0.5,
                    socket_timeout=0.5,
                )
            except Exception:
                self._enabled = False

    def _is_available(self) -> bool:
        return self._enabled and self._client is not None and time.monotonic() >= self._disabled_until

    def _trip_cooldown(self) -> None:
        self._disabled_until = time.monotonic() + _REDIS_FAILURE_COOLDOWN_SECONDS

    @property
    def enabled(self) -> bool:
        return self._enabled

    def get(self, key: str) -> RedisEnvelope | None:
        if not self._is_available():
            return None
        try:
            raw = self._client.get(key)
            if raw is None:
                return None
            obj = json.loads(raw)
            return RedisEnvelope(
                payload=obj.get("payload"),
                cached_at=float(obj.get("cached_at", 0.0)),
                fresh_until=float(obj.get("fresh_until", 0.0)),
                stale_until=float(obj.get("stale_until", 0.0)),
            )
        except Exception:
            self._trip_cooldown()
            return None

    def set(self, key: str, envelope: RedisEnvelope, *, ttl_seconds: int) -> None:
        if not self._is_available():
            return
        try:
            payload = {
                "payload": envelope.payload,
                "cached_at": envelope.cached_at,
                "fresh_until": envelope.fresh_until,
                "stale_until": envelope.stale_until,
            }
            self._client.setex(key, max(1, ttl_seconds), json.dumps(payload, default=str))
        except Exception:
            self._trip_cooldown()
            return

    def invalidate_prefix(self, prefix: str) -> int:
        if not self._is_available():
            return 0
        deleted = 0
        try:
            cursor = 0
            while True:
                cursor, keys = self._client.scan(cursor=cursor, match=f"{prefix}*", count=200)
                if keys:
                    deleted += self._client.delete(*keys)
                if cursor == 0:
                    break
        except Exception:
            self._trip_cooldown()
            return deleted
        return deleted
