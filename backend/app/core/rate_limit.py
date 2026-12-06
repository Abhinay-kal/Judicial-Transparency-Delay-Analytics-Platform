from __future__ import annotations

import os

import redis
from fastapi import Request
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.config import get_settings

settings = get_settings()


def _resolve_storage_uri() -> str:
    if os.environ.get("SKIP_REDIS_WAIT") == "1":
        return "memory://"
    try:
        client = redis.Redis.from_url(
            settings.redis_cache_url,
            socket_connect_timeout=1,
            socket_timeout=1,
        )
        client.ping()
        return settings.redis_cache_url
    except Exception:
        return "memory://"


limiter = Limiter(
    key_func=get_remote_address,
    default_limits=[f"{settings.rate_limit_per_minute}/minute"],
    storage_uri=_resolve_storage_uri(),
    swallow_errors=True,
)


def per_minute_limit(request: Request) -> str:
    """Return endpoint limit string; supports future per-route overrides."""

    return f"{settings.rate_limit_per_minute}/minute"
