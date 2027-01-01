from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from slowapi import _rate_limit_exceeded_handler

from app.api.router import api_router
from app.auth.feedback_auth import require_metrics_auth
from app.core.config import get_settings
from app.core.constants import DISCLAIMER_TEXT
from app.core.logging import setup_logging
from app.core.monitoring import MetricsMiddleware, metrics_response
from app.core.rate_limit import limiter

settings = get_settings()
setup_logging(settings.log_level)


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Startup and shutdown lifecycle hooks."""
    from fastapi_cache import FastAPICache
    from fastapi_cache.backends.redis import RedisBackend
    from fastapi_cache.backends.inmemory import InMemoryBackend
    from redis import asyncio as aioredis
    import logging

    if settings.cache_warmup_enabled:
        from app.tasks.cache_tasks import run_startup_cache_warmup
        run_startup_cache_warmup()

    try:
        redis_url = getattr(settings, "redis_cache_url", "redis://localhost:6380/0")
        redis = aioredis.from_url(redis_url, encoding="utf8", decode_responses=True)
        # Test connection
        await redis.ping()
        FastAPICache.init(RedisBackend(redis), prefix="fastapi-cache")
        logging.info("Initialized FastAPICache with RedisBackend")
    except Exception as e:
        logging.warning(f"Could not connect to Redis for caching: {e}. Falling back to InMemoryBackend.")
        FastAPICache.init(InMemoryBackend(), prefix="fastapi-cache")

    yield


app = FastAPI(title=settings.app_name, debug=settings.app_debug, lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(SlowAPIMiddleware)
app.add_middleware(MetricsMiddleware)

app.include_router(api_router, prefix=settings.api_prefix)


@app.get("/health")
def healthcheck() -> dict[str, str]:
    """Readiness endpoint."""

    return {"status": "ok"}


@app.get("/disclaimer")
def disclaimer() -> dict[str, str]:
    """Public legal disclaimer."""

    return {"disclaimer": DISCLAIMER_TEXT}


@app.get("/metrics", dependencies=[Depends(require_metrics_auth)])
def metrics(_: Request):
    """Prometheus metrics endpoint for monitoring integrations."""

    return metrics_response()

@app.post("/inject-metrics")
def inject_metrics():
    if settings.app_env.lower() == "production":
        raise HTTPException(status_code=404, detail="Not found")
    from app.ingestion.metrics import INGEST_RECORDS_PROCESSED, SCRAPER_SCHEMA_DRIFT_TOTAL
    import random
    
    # Simulate some traffic
    INGEST_RECORDS_PROCESSED.labels(source_name="high_court_rajasthan", outcome="inserted").inc(random.randint(20, 50))
    INGEST_RECORDS_PROCESSED.labels(source_name="high_court_delhi", outcome="inserted").inc(random.randint(10, 30))
    SCRAPER_SCHEMA_DRIFT_TOTAL.labels(source="high_court_rajasthan").inc(random.randint(0, 2))
    
    return {"status": "ok"}

