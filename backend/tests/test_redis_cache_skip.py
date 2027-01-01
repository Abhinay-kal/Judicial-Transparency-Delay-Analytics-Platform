from __future__ import annotations

from app.cache.redis_cache import RedisCache, RedisEnvelope


class _FailingClient:
    def __init__(self) -> None:
        self.calls = 0

    def get(self, _key: str):
        self.calls += 1
        raise ConnectionError("redis unreachable")

    def setex(self, _key: str, _ttl: int, _value: str):
        self.calls += 1
        raise ConnectionError("redis unreachable")


def test_skip_redis_wait_disables_l2_cache(monkeypatch):
    monkeypatch.setenv("SKIP_REDIS_WAIT", "1")
    cache = RedisCache("redis://redis-cache:6380/0")
    assert cache.enabled is False
    assert cache.get("k") is None
    cache.set("k", RedisEnvelope(payload={"ok": True}, cached_at=1.0, fresh_until=2.0, stale_until=3.0), ttl_seconds=10)


def test_redis_failure_trips_cooldown(monkeypatch):
    monkeypatch.delenv("SKIP_REDIS_WAIT", raising=False)
    cache = RedisCache("redis://localhost:6380/0")
    failing = _FailingClient()
    cache._client = failing
    cache._enabled = True

    assert cache.get("k1") is None
    assert failing.calls == 1

    # Subsequent calls during cooldown must not touch the failing client
    assert cache.get("k2") is None
    cache.set("k2", RedisEnvelope(payload={}, cached_at=1.0, fresh_until=2.0, stale_until=3.0), ttl_seconds=10)
    assert failing.calls == 1
