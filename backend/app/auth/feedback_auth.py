from __future__ import annotations

import hmac

from fastapi import Header, HTTPException

from app.core.config import get_settings


def is_admin_actor(admin_id: int | None) -> bool:
    return bool(admin_id and admin_id > 0)


def _extract_token(x_admin_key: str | None, authorization: str | None) -> str:
    candidate = (x_admin_key or "").strip()
    if not candidate and authorization and authorization.lower().startswith("bearer "):
        candidate = authorization[7:].strip()
    return candidate


def require_admin_auth(
    x_admin_key: str | None = Header(default=None, alias="X-Admin-Key"),
    authorization: str | None = Header(default=None, alias="Authorization"),
) -> None:
    """Protect admin endpoints with a constant-time API key check."""
    settings = get_settings()
    expected = (settings.admin_api_key or "").strip()
    if not expected:
        if settings.app_env.lower() == "production":
            raise HTTPException(
                status_code=503,
                detail="Admin authentication is not configured",
            )
        return

    candidate = _extract_token(x_admin_key, authorization)
    if not candidate or not hmac.compare_digest(candidate, expected):
        raise HTTPException(
            status_code=401,
            detail="Invalid or missing admin API key",
        )


def require_metrics_auth(
    x_admin_key: str | None = Header(default=None, alias="X-Admin-Key"),
    authorization: str | None = Header(default=None, alias="Authorization"),
) -> None:
    """Gate /metrics in production while keeping local dev scraping open."""
    if get_settings().app_env.lower() != "production":
        return
    require_admin_auth(x_admin_key=x_admin_key, authorization=authorization)
