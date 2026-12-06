from __future__ import annotations

import argparse
import logging
from pathlib import Path
import sys

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from sqlalchemy import func

from app.db.session import SessionLocal
from app.ingestion.config import get_ingestion_settings
from app.ingestion.models import HEALTH_DISABLED, IngestionSource
from app.ingestion.pipeline import ResilientIngestionPipeline, RetryableFetchError
from scripts.seed import _ensure_ingestion_sources

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("run_ingestion_once")


def main() -> int:
    parser = argparse.ArgumentParser(description="Run a single non-blocking ingestion sweep across active sources.")
    parser.add_argument("--source", help="Run only this specific source_name.")
    parser.add_argument("--limit", type=int, default=0, help="Optional max number of sources to run.")
    args = parser.parse_args()

    settings = get_ingestion_settings()
    db = SessionLocal()
    try:
        total_sources = db.query(func.count(IngestionSource.id)).scalar() or 0
        if total_sources == 0:
            created = _ensure_ingestion_sources(db)
            db.commit()
            logger.info("Initialized %d ingestion_sources rows.", created)

        query = db.query(IngestionSource).filter(
            IngestionSource.is_active.is_(True),
            IngestionSource.health_status != HEALTH_DISABLED,
        )
        if args.source:
            query = query.filter(IngestionSource.source_name == args.source)
        query = query.order_by(IngestionSource.priority.asc(), IngestionSource.id.asc())
        if args.limit > 0:
            query = query.limit(args.limit)

        sources = query.all()
        if not sources:
            logger.warning("No matching active ingestion sources found.")
            return 0

        succeeded = 0
        failed = 0
        total_inserted = 0

        for source in sources:
            pipeline = ResilientIngestionPipeline(db, settings)
            try:
                run = pipeline.run(source, allow_blocking_retry=False)
                inserted = int(run.records_inserted or 0)
                total_inserted += inserted
                if run.status in ("SUCCESS", "PARTIAL"):
                    succeeded += 1
                else:
                    failed += 1
                logger.info(
                    "%s -> status=%s fetched=%s inserted=%s http=%s err=%s",
                    source.source_name,
                    run.status,
                    run.records_fetched,
                    inserted,
                    run.http_status,
                    run.error_summary,
                )
            except RetryableFetchError as exc:
                failed += 1
                logger.warning("%s -> transient failure (no blocking retry): %s", source.source_name, exc)
            except Exception as exc:
                db.rollback()
                failed += 1
                logger.exception("%s -> unexpected error: %s", source.source_name, exc)

        logger.info(
            "Sweep complete: sources=%d succeeded=%d failed=%d total_inserted=%d",
            len(sources),
            succeeded,
            failed,
            total_inserted,
        )
        return 0 if succeeded > 0 or total_inserted > 0 else 1
    finally:
        db.close()


if __name__ == "__main__":
    sys.exit(main())
