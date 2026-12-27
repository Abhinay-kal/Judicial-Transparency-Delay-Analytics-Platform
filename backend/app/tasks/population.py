from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
import logging
import threading
from uuid import uuid4

from app.celery_app import celery_app
from app.db.session import SessionLocal
from app.ingestion.models import (
    POPULATION_FAILED,
    POPULATION_PARTIAL,
    POPULATION_QUEUED,
    POPULATION_RUNNING,
    POPULATION_SUCCESS,
    IngestionSource,
    PopulationRun,
    PopulationSourceRun,
)
from app.queue import QUEUE_NAMES

logger = logging.getLogger(__name__)

_TERMINAL_STATES = {POPULATION_SUCCESS, POPULATION_PARTIAL, POPULATION_FAILED}


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _aggregate_population_run(db, run: PopulationRun) -> None:
    source_runs = (
        db.query(PopulationSourceRun)
        .filter(PopulationSourceRun.population_run_id == run.id)
        .all()
    )
    total = len(source_runs)
    completed = sum(1 for item in source_runs if item.status in _TERMINAL_STATES)
    successful = sum(1 for item in source_runs if item.status == POPULATION_SUCCESS)
    failed = sum(1 for item in source_runs if item.status == POPULATION_FAILED)
    processed = sum(item.records_processed for item in source_runs)
    failed_records = sum(item.records_failed for item in source_runs)

    run.total_sources = total
    run.completed_sources = completed
    run.successful_sources = successful
    run.failed_sources = failed
    run.records_processed = processed
    run.records_failed = failed_records

    if total == 0:
        run.status = POPULATION_SUCCESS
        run.finished_at = _utcnow()
        return

    if completed < total:
        run.status = POPULATION_RUNNING
        run.finished_at = None
        return

    if failed == 0:
        run.status = POPULATION_SUCCESS
    elif successful > 0:
        run.status = POPULATION_PARTIAL
    else:
        run.status = POPULATION_FAILED
    run.finished_at = _utcnow()


def _ensure_sources_seeded(db) -> None:
    """Ensure default ingestion_sources exist when running on a fresh database."""
    if db.query(IngestionSource.id).first() is not None:
        return
    try:
        from scripts.seed import _ensure_ingestion_sources

        created = _ensure_ingestion_sources(db)
        if created:
            db.flush()
    except Exception:
        logger.exception("Failed to auto-seed ingestion sources")


def _execute_source_run(
    db,
    run: PopulationRun,
    source_run: PopulationSourceRun,
    source: IngestionSource,
) -> None:
    """Execute one source ingestion and update both source_run and parent run."""
    from app.ingestion.config import get_ingestion_settings
    from app.ingestion.pipeline import ResilientIngestionPipeline

    source_run.status = POPULATION_RUNNING
    source_run.started_at = source_run.started_at or _utcnow()
    db.flush()

    settings = get_ingestion_settings()
    pipeline = ResilientIngestionPipeline(db, settings)
    run_result = pipeline.run(source)

    source_run.records_processed = int(run_result.records_inserted or 0)
    source_run.records_failed = int(run_result.records_failed or 0)
    source_run.error_summary = run_result.error_summary
    source_run.diagnostics = {
        "ingestion_run_id": run_result.run_id,
        "ingestion_status": run_result.status,
    }
    if run_result.status == "FAILED" or (run_result.error_summary and source_run.records_processed == 0):
        source_run.status = POPULATION_FAILED
    elif source_run.records_failed > 0 or run_result.status == "PARTIAL":
        source_run.status = POPULATION_PARTIAL
    else:
        source_run.status = POPULATION_SUCCESS
    source_run.finished_at = _utcnow()


def expire_stale_population_runs(db, max_age_minutes: int = 15) -> int:
    """Mark stale QUEUED/RUNNING population runs as FAILED so they don't block future triggers."""
    cutoff = _utcnow() - timedelta(minutes=max_age_minutes)
    stale_runs = (
        db.query(PopulationRun)
        .filter(
            PopulationRun.status.in_([POPULATION_QUEUED, POPULATION_RUNNING]),
            PopulationRun.started_at < cutoff,
        )
        .all()
    )
    if not stale_runs:
        return 0
    now = _utcnow()
    for run in stale_runs:
        stale_sources = (
            db.query(PopulationSourceRun)
            .filter(
                PopulationSourceRun.population_run_id == run.id,
                PopulationSourceRun.status.in_([POPULATION_QUEUED, POPULATION_RUNNING]),
            )
            .all()
        )
        for sr in stale_sources:
            sr.status = POPULATION_FAILED
            sr.error_summary = sr.error_summary or "Timed out before completion"
            sr.finished_at = now
        _aggregate_population_run(db, run)
        if run.status in (POPULATION_QUEUED, POPULATION_RUNNING):
            run.status = POPULATION_FAILED
            run.finished_at = now
    db.commit()
    return len(stale_runs)


def prepare_inline_population_run(
    db,
    *,
    run_id: str,
    trigger_type: str = "MANUAL",
    admin_id: int | None = None,
    reason: str | None = None,
) -> tuple[int, list[tuple[int, int]]]:
    """Create PopulationRun and queued PopulationSourceRun rows for inline execution."""
    _ensure_sources_seeded(db)
    run = PopulationRun(
        run_id=run_id,
        trigger_type=trigger_type,
        status=POPULATION_RUNNING,
        admin_id=admin_id,
        reason=reason,
        diagnostics={"trigger": trigger_type.lower(), "mode": "inline"},
    )
    db.add(run)
    db.flush()

    sources = (
        db.query(IngestionSource)
        .filter(IngestionSource.is_active.is_(True))
        .order_by(IngestionSource.priority.asc(), IngestionSource.id.asc())
        .all()
    )

    pairs: list[tuple[int, int]] = []
    for source in sources:
        source_run = PopulationSourceRun(
            population_run_id=run.id,
            source_id=source.id,
            source_name=source.source_name,
            status=POPULATION_QUEUED,
        )
        db.add(source_run)
        db.flush()
        pairs.append((source_run.id, source.id))

    _aggregate_population_run(db, run)
    db.commit()
    return run.id, pairs


def execute_inline_population_run(run_db_id: int, source_pairs: list[tuple[int, int]]) -> None:
    """Run all queued sources in-process using a bounded thread pool."""
    aggregate_lock = threading.Lock()

    def _run_one(pair: tuple[int, int]) -> None:
        source_run_id, source_id = pair
        db = SessionLocal()
        try:
            source = db.get(IngestionSource, source_id)
            source_run = db.get(PopulationSourceRun, source_run_id)
            run = db.get(PopulationRun, run_db_id)
            if source is None or source_run is None or run is None:
                return
            _execute_source_run(db, run, source_run, source)
            db.commit()
        except Exception as exc:
            db.rollback()
            logger.exception("execute_inline_population_run failed: source_id=%s", source_id)
            recovery_db = SessionLocal()
            try:
                source_run = recovery_db.get(PopulationSourceRun, source_run_id)
                if source_run is not None:
                    source_run.status = POPULATION_FAILED
                    source_run.error_summary = str(exc)
                    source_run.finished_at = _utcnow()
                recovery_db.commit()
            finally:
                recovery_db.close()
        finally:
            db.close()

        with aggregate_lock:
            agg_db = SessionLocal()
            try:
                run = agg_db.get(PopulationRun, run_db_id)
                if run is not None:
                    _aggregate_population_run(agg_db, run)
                    agg_db.commit()
            finally:
                agg_db.close()

    with ThreadPoolExecutor(max_workers=4) as executor:
        list(executor.map(_run_one, source_pairs))


@celery_app.task(
    name="app.tasks.population.start_population_run",
    bind=True,
    max_retries=0,
)
def start_population_run(
    self,
    run_id: str | None = None,
    trigger_type: str = "MANUAL",
    admin_id: int | None = None,
    reason: str | None = None,
    queue: str = "ingestion",
    priority: int | None = 6,
) -> dict:
    db = SessionLocal()
    run_identifier = run_id or (datetime.now(timezone.utc).strftime("%Y%m%d") + "-" + str(uuid4())[:8])
    try:
        active_run = (
            db.query(PopulationRun)
            .filter(PopulationRun.status.in_([POPULATION_QUEUED, POPULATION_RUNNING]))
            .order_by(PopulationRun.started_at.desc())
            .first()
        )
        if active_run is not None:
            return {
                "skipped": True,
                "reason": "active_run_exists",
                "active_run_id": active_run.run_id,
            }

        run = PopulationRun(
            run_id=run_identifier,
            trigger_type=trigger_type,
            status=POPULATION_RUNNING,
            admin_id=admin_id,
            reason=reason,
            root_task_id=getattr(self.request, "id", None),
            diagnostics={"trigger": trigger_type.lower()},
        )
        db.add(run)
        db.flush()

        _ensure_sources_seeded(db)
        sources = (
            db.query(IngestionSource)
            .filter(IngestionSource.is_active.is_(True))
            .order_by(IngestionSource.priority.asc(), IngestionSource.id.asc())
            .all()
        )

        source_runs: list[PopulationSourceRun] = []
        for source in sources:
            source_run = PopulationSourceRun(
                population_run_id=run.id,
                source_id=source.id,
                source_name=source.source_name,
                status=POPULATION_QUEUED,
            )
            db.add(source_run)
            source_runs.append(source_run)

        db.flush()

        target_queue = queue if queue in QUEUE_NAMES else "bulk_ingestion"
        for source_run in source_runs:
            task = run_population_source.apply_async(
                kwargs={
                    "population_run_id": run.id,
                    "source_run_id": source_run.id,
                    "source_id": source_run.source_id,
                },
                queue=target_queue,
                priority=priority,
            )
            source_run.task_id = task.id
            source_run.status = POPULATION_RUNNING

        _aggregate_population_run(db, run)
        db.commit()
        return {
            "run_id": run.run_id,
            "run_db_id": run.id,
            "source_runs": len(source_runs),
            "status": run.status,
        }
    except Exception:
        db.rollback()
        logger.exception("start_population_run failed")
        raise
    finally:
        db.close()


def _ensure_sources_seeded(db) -> None:
    """Ensure default ingestion_sources exist when running on a fresh database."""
    if db.query(IngestionSource.id).first() is not None:
        return
    try:
        from scripts.seed import _ensure_ingestion_sources

        created = _ensure_ingestion_sources(db)
        if created:
            db.flush()
    except Exception:
        logger.exception("Failed to auto-seed ingestion sources")


def _execute_source_run(
    db,
    run: PopulationRun,
    source_run: PopulationSourceRun,
    source: IngestionSource,
) -> None:
    """Execute one source ingestion and update both source_run and parent run."""
    from app.ingestion.config import get_ingestion_settings
    from app.ingestion.pipeline import ResilientIngestionPipeline

    source_run.status = POPULATION_RUNNING
    source_run.started_at = source_run.started_at or _utcnow()
    db.flush()

    settings = get_ingestion_settings()
    pipeline = ResilientIngestionPipeline(db, settings)
    run_result = pipeline.run(source)

    source_run.records_processed = int(run_result.records_inserted or 0)
    source_run.records_failed = int(run_result.records_failed or 0)
    source_run.error_summary = run_result.error_summary
    source_run.diagnostics = {
        "ingestion_run_id": run_result.run_id,
        "ingestion_status": run_result.status,
    }
    if run_result.status == "FAILED" or (run_result.error_summary and source_run.records_processed == 0):
        source_run.status = POPULATION_FAILED
    elif source_run.records_failed > 0 or run_result.status == "PARTIAL":
        source_run.status = POPULATION_PARTIAL
    else:
        source_run.status = POPULATION_SUCCESS
    source_run.finished_at = _utcnow()


def expire_stale_population_runs(db, max_age_minutes: int = 15) -> int:
    """Mark stale QUEUED/RUNNING population runs as FAILED so they don't block future triggers."""
    cutoff = _utcnow() - timedelta(minutes=max_age_minutes)
    stale_runs = (
        db.query(PopulationRun)
        .filter(
            PopulationRun.status.in_([POPULATION_QUEUED, POPULATION_RUNNING]),
            PopulationRun.started_at < cutoff,
        )
        .all()
    )
    if not stale_runs:
        return 0
    now = _utcnow()
    for run in stale_runs:
        stale_sources = (
            db.query(PopulationSourceRun)
            .filter(
                PopulationSourceRun.population_run_id == run.id,
                PopulationSourceRun.status.in_([POPULATION_QUEUED, POPULATION_RUNNING]),
            )
            .all()
        )
        for sr in stale_sources:
            sr.status = POPULATION_FAILED
            sr.error_summary = sr.error_summary or "Timed out before completion"
            sr.finished_at = now
        _aggregate_population_run(db, run)
        if run.status in (POPULATION_QUEUED, POPULATION_RUNNING):
            run.status = POPULATION_FAILED
            run.finished_at = now
    db.commit()
    return len(stale_runs)


def prepare_inline_population_run(
    db,
    *,
    run_id: str,
    trigger_type: str = "MANUAL",
    admin_id: int | None = None,
    reason: str | None = None,
) -> tuple[int, list[tuple[int, int]]]:
    """Create PopulationRun and queued PopulationSourceRun rows for inline execution."""
    _ensure_sources_seeded(db)
    run = PopulationRun(
        run_id=run_id,
        trigger_type=trigger_type,
        status=POPULATION_RUNNING,
        admin_id=admin_id,
        reason=reason,
        diagnostics={"trigger": trigger_type.lower(), "mode": "inline"},
    )
    db.add(run)
    db.flush()

    sources = (
        db.query(IngestionSource)
        .filter(IngestionSource.is_active.is_(True))
        .order_by(IngestionSource.priority.asc(), IngestionSource.id.asc())
        .all()
    )

    pairs: list[tuple[int, int]] = []
    for source in sources:
        source_run = PopulationSourceRun(
            population_run_id=run.id,
            source_id=source.id,
            source_name=source.source_name,
            status=POPULATION_QUEUED,
        )
        db.add(source_run)
        db.flush()
        pairs.append((source_run.id, source.id))

    _aggregate_population_run(db, run)
    db.commit()
    return run.id, pairs


def execute_inline_population_run(run_db_id: int, source_pairs: list[tuple[int, int]]) -> None:
    """Run all queued sources in-process using a bounded thread pool."""
    aggregate_lock = threading.Lock()

    def _run_one(pair: tuple[int, int]) -> None:
        source_run_id, source_id = pair
        db = SessionLocal()
        try:
            source = db.get(IngestionSource, source_id)
            source_run = db.get(PopulationSourceRun, source_run_id)
            run = db.get(PopulationRun, run_db_id)
            if source is None or source_run is None or run is None:
                return
            _execute_source_run(db, run, source_run, source)
            db.commit()
        except Exception as exc:
            db.rollback()
            logger.exception("execute_inline_population_run failed: source_id=%s", source_id)
            recovery_db = SessionLocal()
            try:
                source_run = recovery_db.get(PopulationSourceRun, source_run_id)
                if source_run is not None:
                    source_run.status = POPULATION_FAILED
                    source_run.error_summary = str(exc)
                    source_run.finished_at = _utcnow()
                recovery_db.commit()
            finally:
                recovery_db.close()
        finally:
            db.close()

        with aggregate_lock:
            agg_db = SessionLocal()
            try:
                run = agg_db.get(PopulationRun, run_db_id)
                if run is not None:
                    _aggregate_population_run(agg_db, run)
                    agg_db.commit()
            finally:
                agg_db.close()

    with ThreadPoolExecutor(max_workers=4) as executor:
        list(executor.map(_run_one, source_pairs))


@celery_app.task(
    name="app.tasks.population.run_population_source",
    bind=True,
    max_retries=0,
    acks_late=True,
)
def run_population_source(
    self,
    population_run_id: int,
    source_run_id: int,
    source_id: int,
) -> dict:
    db = SessionLocal()
    try:
        source = db.get(IngestionSource, source_id)
        source_run = db.get(PopulationSourceRun, source_run_id)
        run = db.get(PopulationRun, population_run_id)

        if source is None or source_run is None or run is None:
            return {
                "error": "run/source record not found",
                "source_id": source_id,
                "population_run_id": population_run_id,
            }

        _execute_source_run(db, run, source_run, source)
        db.commit()

        return {
            "population_run_id": population_run_id,
            "source_run_id": source_run_id,
            "source_id": source_id,
            "status": source_run.status,
            "processed": source_run.records_processed,
            "failed": source_run.records_failed,
        }
    except Exception as exc:
        db.rollback()
        logger.exception("run_population_source failed: source_id=%s", source_id)

        recovery_db = SessionLocal()
        try:
            source_run = recovery_db.get(PopulationSourceRun, source_run_id)
            run = recovery_db.get(PopulationRun, population_run_id)
            if source_run is not None:
                source_run.status = POPULATION_FAILED
                source_run.error_summary = str(exc)
                source_run.finished_at = _utcnow()
            if run is not None:
                _aggregate_population_run(recovery_db, run)
            recovery_db.commit()
        finally:
            recovery_db.close()
        raise
    finally:
        db.close()
