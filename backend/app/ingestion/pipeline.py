"""Core ten-step resilient ingestion pipeline.

Each invocation of :meth:`ResilientIngestionPipeline.run` executes the
following steps in order, catching exceptions at each boundary so that
failures are isolated and recorded — never silent:

1.  **Start run** — persist a new :class:`~app.ingestion.models.IngestionRun`
    row with status ``RUNNING``.
2.  **Fetch with retries** — HTTP GET with exponential backoff; falls
    back to mirror URLs automatically.
3.  **HTTP validation** — 4 xx / 5 xx responses abort with ``RUN_FAILED``.
4.  **Schema change detection** — compares payload against the stored
    baseline; writes the new snapshot back to *source*.
5.  **Parse** — delegates to the source's registered
    :class:`~app.scrapers.base.BaseScraper` subclass.
6.  **Volume anomaly detection** — compares record count against rolling
    history.
7.  **Raw-payload storage** — persists raw bytes to disk (size-limited).
8.  **Upsert normalised records** — calls
    :func:`~app.services.normalization.upsert_cases_from_normalized_bulk`.
9.  **Prometheus metrics** — updated atomically after upsert.
10. **Source health update** — transitions the source health FSM.

Usage::

    pipeline = ResilientIngestionPipeline(db, settings)
    run = pipeline.run(source)
"""
from __future__ import annotations

import hashlib
import logging
import socket
import time
import uuid
import warnings
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Optional
from urllib.parse import urlparse

import cloudscraper
import requests
from sqlalchemy.orm import Session

from app.ingestion.config import IngestionSettings
from app.ingestion.detectors.parser_confidence import ParserConfidenceScorer
from app.ingestion.detectors.schema_change import SchemaChangeDetector
from app.ingestion.detectors.volume_anomaly import VolumeAnomalyDetector
from app.ingestion.health import update_source_health
from app.ingestion.metrics import (
    DUPLICATE_RATE,
    INGEST_CONFIDENCE_SCORE,
    INGEST_HTTP_ERRORS,
    INGEST_LATENCY_SECONDS,
    INGEST_RECORDS_PROCESSED,
    INGEST_RUN_TOTAL,
    INGEST_SCHEMA_CHANGES,
    INGEST_VOLUME_ANOMALIES,
    RAW_BYTES_INGESTED,
    record_health_gauge,
)
from app.ingestion.firewall import validate_and_route_ingestion_batch
from app.ingestion.models import (
    HEALTH_DISABLED,
    RUN_FAILED,
    RUN_PARTIAL,
    RUN_SUCCESS,
    SOURCE_HTML,
    SOURCE_JSON,
    IngestionRun,
    IngestionSource,
)
from app.ingestion.cas import store_payload
from app.scrapers.sources import (
    ECourtsScraper,
    HighCourtCauseListScraper,
    INDIA_SOURCE_SCRAPERS,
    NJDGScraper,
    SupremeCourtCauseListScraper,
)
from app.storage.storage_client import StorageClient

logger = logging.getLogger(__name__)

_RUNNING = "RUNNING"

_PERMANENT_HTTP_STATUSES = frozenset({401, 403, 404, 410})

_RATE_LIMIT_LUA = """
local current = redis.call('GET', KEYS[1])
if current and tonumber(current) >= tonumber(ARGV[1]) then
    return 0
end
local next_val = redis.call('INCR', KEYS[1])
if next_val == 1 then
    redis.call('EXPIRE', KEYS[1], tonumber(ARGV[2]))
end
return 1
"""
_RATE_LIMIT_REDIS_CLIENTS: dict[str, object] = {}


def _get_rate_limit_redis(redis_url: str):
    """Return a cached Redis client for rate limiting."""
    import redis

    client = _RATE_LIMIT_REDIS_CLIENTS.get(redis_url)
    if client is None:
        client = redis.Redis.from_url(redis_url, decode_responses=True)
        _RATE_LIMIT_REDIS_CLIENTS[redis_url] = client
    return client


class RetryableFetchError(RuntimeError):
    """Raised when a transient fetch failure should be retried asynchronously."""

    def __init__(self, source_name: str, error_summary: str, http_status: int = 0) -> None:
        super().__init__(error_summary)
        self.source_name = source_name
        self.error_summary = error_summary
        self.http_status = http_status


def _is_permanent_fetch_error(exc: requests.RequestException) -> bool:
    """Return True for non-transient network errors (DNS failure, SSL cert error)."""
    if isinstance(exc, requests.exceptions.SSLError):
        return True
    seen: set[int] = set()
    cur: BaseException | None = exc
    while cur is not None and id(cur) not in seen:
        seen.add(id(cur))
        if isinstance(cur, socket.gaierror):
            return True
        cur = cur.__cause__ or cur.__context__
    msg = str(exc).lower()
    return any(
        token in msg
        for token in (
            "nameresolutionerror",
            "failed to resolve",
            "name or service not known",
            "nodename nor servname",
            "certificate verify failed",
        )
    )


def _build_case_uid(source_name: str, case_number: str, filing_year: int) -> str:
    """Build a deterministic case_uid, hashing long case numbers to avoid truncation collisions."""
    if len(case_number) <= 80:
        prefix = case_number
    else:
        digest = hashlib.sha256(case_number.encode("utf-8")).hexdigest()[:12]
        prefix = f"{case_number[:67]}#{digest}"
    return f"{source_name}::{prefix}::{filing_year}"


class ResilientIngestionPipeline:
    """Orchestrates all ten steps for a single source ingestion run."""

    def __init__(self, db: Session, settings: IngestionSettings) -> None:
        self._db = db
        self._s = settings
        self._http = cloudscraper.create_scraper(
            browser={
                'browser': 'chrome',
                'platform': 'windows',
                'mobile': False
            }
        )
        self._storage = StorageClient(base_dir=self._s.ingest_raw_storage_dir)

    # ------------------------------------------------------------------
    # Public entry-point
    # ------------------------------------------------------------------

    def run(
        self,
        source: IngestionSource,
        *,
        allow_blocking_retry: bool = True,
        attempt: int = 0,
    ) -> IngestionRun:
        """Execute all ten steps for *source*.

        Returns the completed (persisted) :class:`IngestionRun` regardless
        of whether the run succeeded or failed.
        """
        if source.health_status == HEALTH_DISABLED or not source.is_active:
            logger.info("Source '%s' is disabled — skipping.", source.source_name)
            # Create a short-circuit run record
            run = self._make_run(source)
            run.status = RUN_FAILED
            run.error_summary = "Source is disabled"
            self._finalise(source, run)
            return run

        run = self._make_run(source)           # step 1
        t0 = time.monotonic()

        # ------------------------------------------------------------------
        # Step 2 — Fetch with retries
        # ------------------------------------------------------------------
        content, http_status, should_retry = self._fetch_with_retries(
            source,
            run,
            allow_blocking_retry=allow_blocking_retry,
            attempt=attempt,
        )
        run.http_status = http_status

        # ------------------------------------------------------------------
        # Step 3 — HTTP validation
        # ------------------------------------------------------------------
        if content is None or http_status >= 400:
            run.status = RUN_FAILED
            run.error_summary = run.error_summary or f"HTTP {http_status}"
            INGEST_HTTP_ERRORS.labels(
                source_name=source.source_name,
                status_code=str(http_status or 0),
            ).inc()
            self._record_latency(source.source_name, t0)
            if not should_retry:
                INGEST_RUN_TOTAL.labels(
                    source_name=source.source_name, status=RUN_FAILED
                ).inc()
                new_health = update_source_health(source, run, self._s)
                record_health_gauge(source.source_name, new_health)
            self._finalise(source, run)
            if should_retry:
                raise RetryableFetchError(source.source_name, run.error_summary, http_status)
            return run

        # ------------------------------------------------------------------
        # Step 4 — Schema change detection
        # ------------------------------------------------------------------
        schema_changed, new_snapshot = self._check_schema(source, content)
        run.schema_change_detected = schema_changed
        if schema_changed:
            INGEST_SCHEMA_CHANGES.labels(source_name=source.source_name).inc()
            logger.warning(
                "Schema change detected for source '%s'.", source.source_name
            )

        # ------------------------------------------------------------------
        # Step 5 — Parse
        # ------------------------------------------------------------------
        records, parse_errors = self._parse(source, content, run)

        # ------------------------------------------------------------------
        # Step 6 — Volume anomaly detection
        # ------------------------------------------------------------------
        self._check_volume_anomaly(source, run, len(records))

        # ------------------------------------------------------------------
        # Step 7 — Upsert normalised records
        # ------------------------------------------------------------------
        inserted, failed = self._upsert_records(source, records, run)

        # ------------------------------------------------------------------
        # Step 8 — Store raw payload (ONLY IF FAILED, ANOMALOUS, OR SCHEMA CHANGED)
        # ------------------------------------------------------------------
        if schema_changed or parse_errors > 0 or failed > 0 or inserted == 0:
            raw_path = self._store_raw(source, run, content)
            run.raw_payload_location = raw_path
        else:
            run.raw_payload_location = None

        # ------------------------------------------------------------------
        # Step 9 — Prometheus metrics
        # ------------------------------------------------------------------
        conf_score = self._compute_confidence(source, records, parse_errors)
        run.parser_confidence_score = conf_score
        run.records_fetched = len(records) + parse_errors
        run.records_parsed = len(records)
        run.records_inserted = inserted
        run.records_failed = failed + parse_errors

        INGEST_RECORDS_PROCESSED.labels(
            source_name=source.source_name, outcome="inserted"
        ).inc(inserted)
        INGEST_RECORDS_PROCESSED.labels(
            source_name=source.source_name, outcome="failed"
        ).inc(failed + parse_errors)
        INGEST_CONFIDENCE_SCORE.labels(source_name=source.source_name).set(conf_score)

        # Determine final run status
        if failed + parse_errors == 0 and not schema_changed:
            run.status = RUN_SUCCESS
        elif inserted > 0:
            run.status = RUN_PARTIAL
        else:
            run.status = RUN_FAILED

        self._record_latency(source.source_name, t0)
        INGEST_RUN_TOTAL.labels(
            source_name=source.source_name, status=run.status
        ).inc()

        # ------------------------------------------------------------------
        # Step 10 — Update source health FSM
        # ------------------------------------------------------------------
        new_health = update_source_health(source, run, self._s)
        record_health_gauge(source.source_name, new_health)

        if new_snapshot is not None:
            source.schema_baseline = new_snapshot

        self._finalise(source, run)
        return run

    # ------------------------------------------------------------------
    # Step implementations
    # ------------------------------------------------------------------

    def _make_run(self, source: IngestionSource) -> IngestionRun:
        run = IngestionRun(
            run_id=str(uuid.uuid4()),
            source_id=source.id,
            started_at=datetime.now(timezone.utc),
            status=_RUNNING,
            parser_version=source.parser_version,
            provenance_json={
                "source_name": source.source_name,
                "source_type": source.source_type,
            },
        )
        self._db.add(run)
        self._db.flush()  # assign DB id without committing outer txn
        return run

    def _wait_for_rate_limit(self, source_name: str) -> None:
        """Global Redis-based token bucket to prevent DDoS bans from courts."""
        import redis
        from app.core.config import get_settings

        settings = get_settings()
        limit = settings.ingestion_rate_limit_per_minute
        if limit <= 0:
            return

        try:
            r = _get_rate_limit_redis(settings.redis_cache_url)
            key = f"rate_limit:{source_name}"
            for _ in range(5):
                allowed = r.eval(_RATE_LIMIT_LUA, 1, key, limit, 60)
                if allowed:
                    return
                time.sleep(1)
        except redis.exceptions.RedisError as exc:
            logger.warning(
                "Redis rate-limiter unavailable for '%s', proceeding without distributed lock: %s",
                source_name,
                exc,
            )

    def _read_bounded_content(self, resp: requests.Response, url: str) -> bytes:
        """Read response body up to ingest_max_raw_payload_mb to prevent OOM."""
        max_bytes = max(1, self._s.ingest_max_raw_payload_mb) * 1024 * 1024
        chunks: list[bytes] = []
        total = 0
        for chunk in resp.iter_content(chunk_size=65536):
            if not chunk:
                continue
            total += len(chunk)
            if total > max_bytes:
                raise requests.RequestException(
                    f"Response from {url} exceeded {self._s.ingest_max_raw_payload_mb} MB limit"
                )
            chunks.append(chunk)
        return b"".join(chunks)

    def _fetch_with_retries(
        self,
        source: IngestionSource,
        run: IngestionRun,
        *,
        allow_blocking_retry: bool = True,
        attempt: int = 0,
    ) -> tuple[Optional[bytes], int, bool]:
        """Try base_url then mirror URLs, failing fast on permanent DNS/SSL/4xx errors."""
        urls = [source.base_url] + list(source.mirror_urls or [])
        last_status = 0
        max_attempts = self._s.ingest_retry_limit
        attempts = range(max_attempts + 1) if allow_blocking_retry else (attempt,)

        for cur_attempt in attempts:
            if allow_blocking_retry and cur_attempt > 0:
                delay = self._s.ingest_backoff_base_seconds * (2 ** cur_attempt)
                logger.info(
                    "Source '%s' retry %d/%d after %ds back-off.",
                    source.source_name,
                    cur_attempt,
                    max_attempts,
                    delay,
                )
                time.sleep(delay)

            # Try base_url and all mirror_urls within this attempt before giving up/retrying.
            urls_to_try = urls if not allow_blocking_retry else (urls[min(cur_attempt, len(urls) - 1)],)
            all_permanent = True

            for url in urls_to_try:
                self._wait_for_rate_limit(source.source_name)
                try:
                    with self._http.get(url, timeout=(8, 20), stream=True) as resp:
                        last_status = resp.status_code
                        if resp.status_code < 400:
                            return self._read_bounded_content(resp, url), resp.status_code, False

                    run.error_summary = f"HTTP {resp.status_code} from {url}"
                    if resp.status_code in _PERMANENT_HTTP_STATUSES:
                        logger.warning(
                            "Source '%s' returned HTTP %d from %s.",
                            source.source_name,
                            resp.status_code,
                            url,
                        )
                    else:
                        all_permanent = False

                except requests.exceptions.SSLError as ssl_exc:
                    host = (urlparse(url).hostname or "").lower()
                    if host.endswith((".gov.in", ".nic.in")):
                        logger.warning(
                            "Source '%s' SSL verification failed for %s; retrying with verify=False",
                            source.source_name,
                            url,
                        )
                        try:
                            with warnings.catch_warnings():
                                warnings.simplefilter("ignore")
                                with requests.get(
                                    url,
                                    timeout=(8, 20),
                                    stream=True,
                                    verify=False,
                                    headers=dict(self._http.headers),
                                ) as resp:
                                    last_status = resp.status_code
                                    if resp.status_code < 400:
                                        return self._read_bounded_content(resp, url), resp.status_code, False
                            run.error_summary = f"HTTP {resp.status_code} from {url}"
                            if resp.status_code not in _PERMANENT_HTTP_STATUSES:
                                all_permanent = False
                            continue
                        except requests.RequestException as fallback_exc:
                            last_status = 0
                            run.error_summary = f"Fetch error: {fallback_exc}"
                            logger.warning("Source '%s' fetch error (%s): %s", source.source_name, url, fallback_exc)
                            if not _is_permanent_fetch_error(fallback_exc):
                                all_permanent = False
                            continue
                    last_status = 0
                    run.error_summary = f"Fetch error: {ssl_exc}"
                    logger.warning("Source '%s' SSL error (%s): %s", source.source_name, url, ssl_exc)

                except requests.RequestException as exc:
                    last_status = 0
                    run.error_summary = f"Fetch error: {exc}"
                    logger.warning("Source '%s' fetch error (%s): %s", source.source_name, url, exc)
                    if not _is_permanent_fetch_error(exc):
                        all_permanent = False

            if all_permanent:
                return None, last_status, False
            if not allow_blocking_retry:
                return None, last_status, cur_attempt < max_attempts

        return None, last_status, False

    def _check_schema(
        self,
        source: IngestionSource,
        content: bytes,
    ) -> tuple[bool, Optional[dict]]:
        detector = SchemaChangeDetector(
            threshold=self._s.ingest_schema_mismatch_threshold,
            source_config=source.config_json or {},
        )
        baseline = source.schema_baseline

        if source.source_type == SOURCE_HTML:
            result = detector.check_html(content, baseline)
        elif source.source_type == SOURCE_JSON:
            try:
                import json as _json
                payload = _json.loads(content)
            except Exception:
                payload = {}
            result = detector.check_json(payload, baseline)
        else:
            return False, None

        return result.is_changed, result.new_snapshot

    def _parse(
        self,
        source: IngestionSource,
        content: bytes,
        run: IngestionRun,
    ) -> tuple[list[dict], int]:
        """Delegate to the source's registered scraper."""
        from app.scrapers.base import ScrapeResult

        scraper_cls = self._resolve_scraper(source)
        if scraper_cls is None:
            logger.warning(
                "No scraper registered for source '%s' — skipping parse.",
                source.source_name,
            )
            return [], 0

        scraper = scraper_cls()
        raw = ScrapeResult(
            source=source.source_name,
            url=source.base_url,
            content=content,
            content_type="text/html",
            checksum="",
            raw_storage_path="",
        )
        records: list[dict] = []
        parse_errors = 0
        try:
            parsed = scraper.parse(raw)
            records = parsed if parsed else []
        except Exception as exc:
            parse_errors = 1
            run.error_summary = (run.error_summary or "") + f" | parse error: {exc}"
            logger.exception(
                "Parse error for source '%s': %s", source.source_name, exc
            )

        return records, parse_errors

    def _check_volume_anomaly(
        self,
        source: IngestionSource,
        run: IngestionRun,
        current_count: int,
    ) -> None:
        from sqlalchemy import desc

        history = (
            self._db.query(IngestionRun.records_fetched)
            .filter(
                IngestionRun.source_id == source.id,
                IngestionRun.status.in_([RUN_SUCCESS, RUN_PARTIAL]),
                IngestionRun.records_fetched.isnot(None),
            )
            .order_by(desc(IngestionRun.started_at))
            .limit(10)
            .all()
        )
        historical = [row[0] for row in history]
        detector = VolumeAnomalyDetector(threshold=self._s.ingest_volume_anomaly_ratio)
        result = detector.check(current_count, historical)
        run.volume_anomaly_detected = result.is_anomaly
        if result.is_anomaly:
            INGEST_VOLUME_ANOMALIES.labels(
                source_name=source.source_name, direction=result.direction
            ).inc()
            logger.warning(
                "Volume anomaly '%s' for '%s': current=%d, median=%.1f",
                result.direction,
                source.source_name,
                current_count,
                result.rolling_median,
            )

    def _store_raw(
        self,
        source: IngestionSource,
        run: IngestionRun,
        content: bytes,
    ) -> Optional[str]:
        max_bytes = self._s.ingest_max_raw_payload_mb * 1024 * 1024
        if len(content) > max_bytes:
            logger.warning(
                "Raw payload for '%s' exceeds size limit (%dMB) — not stored.",
                source.source_name,
                self._s.ingest_max_raw_payload_mb,
            )
            return None
        try:
            RAW_BYTES_INGESTED.labels(source_name=source.source_name).inc(len(content))
            cas_result = store_payload(
                self._db,
                self._storage,
                payload=content,
                media_type=source.source_type,
                source_id=source.id,
                ingestion_run_id=run.id,
                provenance={"run_id": run.run_id, "source": source.source_name},
            )
            run.raw_payload_checksum = cas_result.checksum
            run.raw_object_ref = cas_result.storage_ref
            duplicate_rate = 1.0 if cas_result.is_duplicate else 0.0
            DUPLICATE_RATE.labels(source_name=source.source_name).set(duplicate_rate)
            return cas_result.storage_ref
        except Exception as exc:
            logger.error(
                "Failed to store raw payload for '%s': %s", source.source_name, exc
            )
            return None

    def _upsert_records(
        self,
        source: IngestionSource,
        records: list[dict],
        run: IngestionRun,
    ) -> tuple[int, int]:
        from app.services.normalization import (
            is_connection_loss_error,
            normalize_case_record,
            upsert_cases_from_normalized_bulk,
        )

        normalized_records: list[dict] = []
        validated_payloads = validate_and_route_ingestion_batch(records)
        failed = len(records) - len(validated_payloads)

        for payload in validated_payloads:
            try:
                # Deduce status from outcome text
                outcome_lower = (payload.raw_outcome_text or "").lower()
                is_disposed = any(kw in outcome_lower for kw in ["disposed", "dismissed", "allowed", "decreed", "settled", "withdrawn"])
                derived_status = "disposed" if is_disposed else "pending"

                normalized_records.append(
                    normalize_case_record(
                        {
                            "case_uid": _build_case_uid(
                                source.source_name,
                                payload.case_number,
                                payload.filing_year,
                            ),
                            "case_number": payload.case_number,
                            "filing_date": date(payload.filing_year, 1, 1),
                            "next_hearing_date": payload.hearing_date,
                            "court_name": payload.court_name or source.source_name,
                            "court_level": payload.court_level or "district",
                            "state": payload.state or "Unknown",
                            "status": derived_status,
                            "source_url": payload.source_url or source.base_url,
                            "source_fields": {
                                "raw_bench_string": payload.raw_bench_string,
                                "raw_outcome_text": payload.raw_outcome_text,
                                "ingestion_run_id": run.run_id,
                                "petitioner_advocate": payload.petitioner_advocate,
                                "respondent_advocate": payload.respondent_advocate,
                            },
                        }
                    )
                )
            except Exception as exc:
                failed += 1
                logger.exception(
                    "Normalization failed after firewall for source '%s', case=%s: %s",
                    source.source_name,
                    payload.case_number,
                    exc,
                )

        if not normalized_records:
            return 0, failed

        # Deduplicate records on both unique constraints before bulk upsert
        # so a single statement never conflicts twice on (case_number, filing_year) or case_uid.
        unique_records: dict[tuple[str, int], dict] = {}
        seen_uids: set[str] = set()
        for rec in normalized_records:
            key = (rec["case_number"], rec["filing_year"])
            uid = rec["case_uid"]
            if key in unique_records or uid in seen_uids:
                continue
            unique_records[key] = rec
            seen_uids.add(uid)
        deduped_records = list(unique_records.values())

        try:
            with self._db.begin_nested():
                inserted = upsert_cases_from_normalized_bulk(self._db, deduped_records)
            return inserted, failed
        except Exception as exc:
            if is_connection_loss_error(exc):
                logger.exception(
                    "Bulk upsert failed due to database connection loss for '%s': %s",
                    source.source_name,
                    exc,
                )
            else:
                logger.exception("Bulk upsert failed for source '%s': %s", source.source_name, exc)

            return 0, failed + len(deduped_records)

    @staticmethod
    def _compute_confidence(
        source: IngestionSource,
        records: list[dict],
        parse_errors: int,
    ) -> float:
        config = source.config_json or {}
        required_fields = config.get("required_fields", [])
        scorer = ParserConfidenceScorer(required_fields=required_fields)
        return scorer.score(records, parse_error_count=parse_errors)

    def _finalise(self, source: IngestionSource, run: IngestionRun) -> None:
        run.finished_at = datetime.now(timezone.utc)
        source.last_attempt_at = run.finished_at
        try:
            self._db.commit()
        except Exception as exc:
            self._db.rollback()
            logger.error(
                "Failed to commit run for source '%s': %s",
                source.source_name,
                exc,
            )

    @staticmethod
    def _record_latency(source_name: str, t0: float) -> None:
        INGEST_LATENCY_SECONDS.labels(source_name=source_name).observe(
            time.monotonic() - t0
        )

    # ------------------------------------------------------------------
    # Scraper registry
    # ------------------------------------------------------------------

    _SCRAPER_REGISTRY: dict[str, type] = {
        # Canonical scraper source names
        "njdg": NJDGScraper,
        "ecourts": ECourtsScraper,
        "supreme_court": SupremeCourtCauseListScraper,
        "high_court": HighCourtCauseListScraper,
        # Backward-compatible aliases for existing ingestion_sources rows
        "ecourts_services": ECourtsScraper,
        "supreme_court_causelist": SupremeCourtCauseListScraper,
    }
    overlap = set(_SCRAPER_REGISTRY).intersection(INDIA_SOURCE_SCRAPERS)
    if overlap:
        raise RuntimeError(
            f"Duplicate source names detected in scraper registry: {sorted(overlap)}"
        )
    _SCRAPER_REGISTRY.update(INDIA_SOURCE_SCRAPERS)

    @classmethod
    def register_scraper(cls, source_name: str, scraper_cls: type) -> None:
        """Register a :class:`~app.scrapers.base.BaseScraper` subclass
        for a given *source_name*.  Called at module import time by each
        scraper module.
        """
        cls._SCRAPER_REGISTRY[source_name] = scraper_cls

    @classmethod
    def _resolve_scraper(cls, source: IngestionSource) -> Optional[type]:
        return cls._SCRAPER_REGISTRY.get(source.source_name)
