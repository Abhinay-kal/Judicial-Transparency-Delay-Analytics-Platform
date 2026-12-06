## 2026-12-06 14:25 | Antigravity | Fix 404 sidebar/sitemap routes and add free cloud deployment configs
- Changed: frontend/app/layout.tsx, frontend/app/sitemap.ts, backend/app/main.py, backend/bootstrap.sh, backend/app/ingestion/pipeline.py, backend/scripts/run_ingestion_once.py, .gitignore, deploy/hf-space/Dockerfile, deploy/hf-space/README.md, .github/workflows/daily-ingestion.yml
- Why: Replace 404 sidebar/sitemap links with valid Next.js routes, guard /inject-metrics in production, allow Redis-less startup/cron runs, and add HF Spaces + GitHub Actions deployment files.
- Verify: `next build` passed; all 9 frontend/SEO routes returned HTTP 200; `run_ingestion_once.py --source high_court_delhi` inserted 12/12; `pytest` (44 passed); `APP_ENV=production` /inject-metrics returned 404; `sh -n backend/bootstrap.sh` passed.
- Undo: Revert the layout/sitemap/backend/gitignore edits and remove deploy/hf-space/, run_ingestion_once.py, and daily-ingestion.yml.
- Risks/unknown: Cloud accounts (Neon, HF Spaces, Vercel, Cloudflare) still need to be wired in Step 3.
- Git: plain folder: daily backup

## 2026-12-06 13:59 | Antigravity | Integrate pendency.in domain across backend CORS, settings, and frontend metadata
- Changed: backend/app/core/config.py, backend/app/ingestion/config.py, backend/app/main.py, .env.example, .env, frontend/app/layout.tsx, frontend/app/cases/[id]/page.tsx, frontend/app/robots.ts, frontend/app/sitemap.ts
- Why: Bind pendency.in / www.pendency.in across CORS, email/bot defaults, SEO metadata, and remove the hardcoded fake taxpayer ticker.
- Verify: `next build` passed; `curl` /health with Origin https://pendency.in, /robots.txt, /sitemap.xml, /hub passed; TestClient CORS checks passed; `pytest -p no:cacheprovider -q tests/test_ingestion.py app/tests/test_ingestion_integration_minimal.py` (44 passed).
- Undo: Restore previous defaults/CORS (`*`), restore ticker in layout.tsx, delete robots.ts & sitemap.ts, and rebuild frontend.
- Risks/unknown: Full backend pytest suite outside ingestion tests was not run; live DNS/Vercel/HF Spaces records still need to be added by the user.
- Git: plain folder: daily backup

## 2026-12-06 13:52 | Antigravity | Upgrade Supreme Court and NCLT scrapers to parse live cause-list PDFs
- Changed: backend/app/scrapers/sources/india_sources.py, backend/app/scrapers/sources/supreme_court.py, backend/app/scrapers/base.py
- Why: Extract real case numbers, filing years, hearing dates, and benches from SC and NCLT cause-list PDFs; use cloudscraper in BaseScraper so sci.gov.in does not 403.
- Verify: `pytest -p no:cacheprovider -q tests/test_ingestion.py app/tests/test_ingestion_integration_minimal.py` (44 passed); live runs (tribunal_nclt 40/40, supreme_court_causelist 40/40; total DB cases = 124).
- Undo: Revert the three scraper files and restart backend/celery-worker.
- Risks/unknown: Form/AJAX portals (Kerala, Madras, Allahabad, PHHC) and AWS Open Data S3 bulk importer remain for the next phase.
- Git: plain folder: daily backup

## 2026-12-06 01:40 | Antigravity | Bundle CA certs for 8 SSL_FAIL portals, fix 3 DNS URLs, disable 3 stub sources
- Changed: backend/certs/court_ca_*.crt, backend/Dockerfile, backend/.dockerignore, backend/app/ingestion/source_specs.py, PostgreSQL ingestion_sources
- Why: Trust missing intermediate/root CAs with strict TLS, update retired SC/Kerala/Madras URLs, and disable stub sources (njdg, ecourts_services, high_court).
- Verify: `pytest -p no:cacheprovider -q tests/test_ingestion.py app/tests/test_ingestion_integration_minimal.py` (44 passed); live HTTP probe (10/11 returned HTTP 200 with verify=True; hphighcourt.nic.in has *.hp.gov.in hostname mismatch).
- Undo: Revert Dockerfile, .dockerignore, source_specs.py, delete backend/certs/, re-enable sources in DB, and rebuild.
- Risks/unknown: hphighcourt.nic.in still fails TLS due to server-side CN=*.hp.gov.in mismatch; generic HTML scrapers for newly unblocked portals still need court-specific cause-list adapters.
- Git: plain folder: daily backup

## 2026-12-06 01:00 | Antigravity | Remove placeholder scraper output, add case validation + NCLAT/DHC parsers, purge 352 junk rows
- Changed: backend/app/scrapers/sources/india_sources.py, PostgreSQL cases/case_predictions/flags
- Why: Stop scraping homepage navbars and generating [PLACEHOLDER] rows; extract real case numbers/dates/benches for NCLAT and Delhi HC.
- Verify: `pytest -p no:cacheprovider -q tests/test_ingestion.py app/tests/test_ingestion_integration_minimal.py` (44 passed); live runs (NCLAT 40/40, DHC 1/1, AP HC 2/2); purged 352 junk rows leaving 43 valid cases.
- Undo: Revert backend/app/scrapers/sources/india_sources.py and restart backend/celery-worker.
- Risks/unknown: Generic HTML sources with no matching case numbers now return 0 records instead of placeholders; DHC display board has few rows outside court hours.
- Git: plain folder: daily backup

## 2026-12-06 00:27 | Antigravity | Document data acquisition pipeline, 33 sources, and recent job runs
- Changed: docs/DATA_ACQUISITION_PIPELINE.md, docs/INGESTION_SOURCES.md, docs/RECENT_INGESTION_JOBS.md
- Why: Provide Mermaid architecture/pipeline diagrams and live Postgres snapshots of all 33 sources and recent ingestion/population runs.
- Verify: Queried ingestion_sources, ingestion_runs, and population_runs directly from Postgres and matched all rows.
- Undo: Delete the three new markdown files in docs/.
- Risks/unknown: Snapshot tables in INGESTION_SOURCES.md and RECENT_INGESTION_JOBS.md are point-in-time (2026-12-06 00:26 IST).
- Git: plain folder: daily backup

## 2026-12-06 00:05 | Antigravity | Replace blocking retry sleep with Celery retries/fail-fast and fix case_uid UniqueViolation
- Changed: backend/app/ingestion/pipeline.py, backend/app/tasks/ingestion_tasks.py, backend/app/services/normalization.py
- Why: Stop DNS/SSL/4xx errors from blocking Celery workers for 240s, offload transient retries to Celery countdown, and prevent UniqueViolation on cases_case_uid_key.
- Verify: `pytest -p no:cacheprovider -q tests/test_ingestion.py app/tests/test_ingestion_integration_minimal.py` (44 passed); live pipeline test (high_court_delhi 10/10 in 0.83s, tribunal_nclat 7/7 in 0.5s, supreme_court_causelist failed fast in 0.01s).
- Undo: Revert the three backend files and restart `backend`, `celery-worker`, and `celery-beat`.
- Risks/unknown: Full 33-source Celery sweep not re-run after restart; transient Celery self.retry() path was not exercised against a live 5xx endpoint.
- Git: plain folder: daily backup

## 2026-12-05 23:56 | Antigravity | Remove seed/demo DB data, disable AUTO_SEED_DB, and verify data acquisition
- Changed: docker-compose.yml, PostgreSQL data (deleted seed::delhi-hc::001, Justice A. Mehra, Shri Example Minister, seed hearings/adjournments/orders/flags)
- Why: Remove all placeholder/demo rows and prevent scripts/seed.py from re-inserting them on container restart; verify live ingestion.
- Verify: DB counts (261 real cases, 0 judges/officials/seed hearings); live pipeline test on high_court_delhi & high_court_meghalaya (10/10 inserted each, HTTP 200).
- Undo: Set AUTO_SEED_DB: "true" in docker-compose.yml and run `make seed` to restore seed rows.
- Risks/unknown: Celery worker pool is saturated by failing sources sleeping 120s until SoftTimeLimitExceeded; tribunal_nclat hit UniqueViolation on bulk upsert.
- Git: plain folder: daily backup

## 2026-12-05 23:46 | Antigravity | Restart Docker Desktop, materialize iCloud files, and remap frontend to 3003
- Changed: docker-compose.yml
- Why: Remapped frontend host port from 3000 to ${FRONTEND_PORT:-3003}:3000 so news-dashboard-browserless-1 stays untouched on 3000.
- Verify: Ran `docker compose ps` (all 9 up; backend/db/redis/celery healthy), `curl -fsS http://localhost:8000/health` ({"status":"ok"}), and `curl -fsS http://localhost:3003` (HTTP 200).
- Undo: Restore `"3000:3000"` in docker-compose.yml and run `docker compose up -d frontend`.
- Risks/unknown: iCloud Drive may re-evict files on ~/Desktop over time; frontend was in `health: starting` at check time though HTTP 200 succeeded.
- Git: plain folder: daily backup

## 2026-12-03 17:11 | Antigravity | Launch full production Docker Compose stack locally without port conflicts
- Changed: docker-compose.yml, backend/.dockerignore
- Why: Avoid host port conflicts on 6379 (redis) and 3001 (grafana) and exclude .venv312 from backend Docker build context.
- Verify: Ran `docker compose ps`, `curl -fsS http://localhost:8000/health` ({"status":"ok"}), and `curl -fsS http://localhost:3000` (HTTP 200).
- Undo: Restore ports `6379:6379` and `3001:3000` in docker-compose.yml and revert backend/.dockerignore; run `docker compose down`.
- Risks/unknown: celery-worker and celery-beat were still in `health: starting` at check time; backend uses existing image with ./backend bind-mounted.
- Git: plain folder: daily backup
