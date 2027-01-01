## 2027-01-02 | Claude Code | Fix baseline 502, RTI imports and database test safety
- Changed: backend/app/db/population_cache.py, backend/app/rti/{validation,export}.py, backend/requirements.txt, backend/conftest.py (new), backend/tests (guard, phase 2, phase 4)
- Why: /delay-detection/baseline returned 502 (missing cache table broke the transaction); database tests wrote to the configured database
- Verify: full backend run with TEST_DATABASE_URL set (see backend/conftest.py): 333 passed, 26 failed, 1 error; before: 271, 52, 16
- Undo: revert the pull request
- Risks/unknown: population_baseline_cache table still does not exist, so the baseline lives in memory only; test_single_judge fails on a scoring question; other failures are outdated tests
- Git: branch test/safe-backend-tests, pull request to main

## 2027-01-01 23:20 | Claude Code | Remove saved scraper pages
- Changed: backend/backend/raw_data/ (992 files deleted), .gitignore
- Why: scraper output was committed by mistake; it was most of the repo's files and size
- Verify: backend tests give the same result with and without the folder (271 passed, 52 failed, 16 errors, all failing before too)
- Undo: revert the pull request
- Risks/unknown: pulling this deletes the tracked copies in a local checkout; the files stay in git history
- Git: branch refactor/remove-saved-pages, pull request to main

## 2027-01-01 22:56 | Claude Code | Remove generated code graph
- Changed: graphify-out/ (deleted), .gitignore, README.md (graph picture section and graph.html line)
- Why: one 3.6 MB generated HTML file made GitHub label the repo HTML; the picture was unreadable
- Verify: git grep finds no remaining links to the folder; app tests not run (no app code changed)
- Undo: revert the pull request
- Risks/unknown: old files stay in git history, so clone size does not shrink
- Git: branch docs/remove-generated-graph, pull request to main

## 2027-01-01 22:31 | Antigravity | Rebuild backend/.venv311 (Python 3.11.15) and verify auth + ingestion tests
- Changed: backend/.venv311 (local env only)
- Why: Restore local pytest/TestClient matching render.yaml Python 3.11 runtime before deploying F1-F9.
- Verify: `backend/.venv311/bin/pytest -q tests/test_ingestion.py app/tests/test_ingestion_integration_minimal.py` PASSED (44 passed, 6 warnings); FastAPI TestClient auth + config assertions PASSED (503 missing key, 401 wrong/missing key, 200 valid X-Admin-Key/Bearer, /health 200, app_debug=False, pool 5/5).
- Undo: Delete `backend/.venv311/`.
- Risks/unknown: Full DB-backed test suite for `build_explanation_contexts_bulk` was not run against Postgres yet.
- Git: plain folder: daily backup

## 2027-01-01 19:27 | Antigravity | Clean stray root scripts and archive .git-original-backup
- Changed: scripts/archive/{check_db,check_migrations,fix_api_base,restore_migrations,trigger_population,validate_duplicate_fix}.py, removed scratch.py, moved .git-original-backup to ~/Desktop/Projects/.archive/judiciary_accountibility-git-original-backup
- Why: Declutter repo root for recruiter/portfolio readiness; none of the 7 scripts were referenced in Makefile, docker-compose, workflows, README, or backend/scripts.
- Verify: `ls` confirmed no `.py` files remain at root and all 6 scripts are in `scripts/archive/`.
- Undo: Move the 6 scripts back to root, restore `.git-original-backup/` from `~/Desktop/Projects/.archive/`, and recover `scratch.py` from daily backup if needed.
- Risks/unknown: Low; `.git-original-backup/` is preserved outside the repo.
- Git: plain folder: daily backup

## 2027-01-01 19:25 | Antigravity | Hardening & config cleanup (F5-F9)
- Changed: backend/bootstrap.sh, backend/app/ingestion/pipeline.py, backend/app/core/config.py, frontend/next.config.ts, frontend/app/hub/page.tsx
- Why: Replace verify=False SSL fallback with bundled court CA certs, skip dead Redis rate-limit calls when SKIP_REDIS_WAIT=1, add proxy headers for rate limiting, add baseline Next.js security headers, default app_debug=False, remove judge_atribution_batch_size typo, and reuse API_BASE.
- Verify: `sh -n backend/bootstrap.sh` and `python3 -m py_compile` PASSED; frontend build/tsc and live Render/Vercel header checks NOT VERIFIED yet (pending deploy).
- Undo: Revert the 5 listed files.
- Risks/unknown: Any court portal whose cert is missing from backend/certs/*.crt will now fail cleanly with an SSL error instead of falling back to verify=False.
- Git: plain folder: daily backup

## 2027-01-01 19:24 | Antigravity | Fix /api/v1/cases N+1 query storm and right-size DB pool (F2 + F3)
- Changed: backend/app/explanations/context.py, backend/app/explanations/generator.py, backend/app/impact/narratives.py, backend/app/api/routes/cases.py, backend/app/core/config.py, backend/app/db/session.py, render.yaml
- Why: list_cases called build_explanation_context twice per case (up to 16 SQL queries/case -> 15.7s for page_size=5 on Neon); SQLAlchemy pool was hardcoded to 50/100.
- Verify: `python3 -m py_compile` PASSED on all 6 files; runtime pytest/live latency benchmark NOT VERIFIED yet (broken .venv312 interpreter; live API not yet deployed).
- Undo: Revert the listed files to drop build_explanation_contexts_bulk and restore pool_size=50/max_overflow=100.
- Risks/unknown: SurvivalCurve batch query fetches curves matching grouping_value IN (...); benchmark live /api/v1/cases after Render deploy.
- Git: plain folder: daily backup

## 2027-01-01 19:22 | Antigravity | Protect all /admin/* API routes and /metrics with ADMIN_API_KEY (F1 + F4)
- Changed: backend/app/auth/feedback_auth.py, backend/app/core/config.py, backend/app/main.py, backend/app/api/routes/{admin_population,admin_data_overview,admin_corrections,admin_feedback,admin_judges,admin_hearings,admin_importance,queue_admin}.py, render.yaml, .env.example, frontend/components/api.ts, frontend/components/AdminCorrectionQueue.tsx, frontend/components/admin/IndiaSourcesMap.tsx, frontend/app/admin/{population,data-overview,feedback}/page.tsx
- Why: All 8 admin routers and /metrics were publicly accessible with no real authentication (is_admin_actor only checked admin_id > 0).
- Verify: `python3 -m py_compile` PASSED on all 11 backend files; runtime pytest/FastAPI TestClient BLOCKED/SKIPPED (broken .venv312 interpreter, no fastapi in system python3); frontend tsc NOT VERIFIED (hung earlier and cancelled).
- Undo: Remove require_admin_auth/require_metrics_auth dependencies and revert adminFetch calls back to fetch.
- Risks/unknown: Set ADMIN_API_KEY in Render dashboard before deploying, otherwise /admin/* and /metrics will fail closed (HTTP 503).
- Git: plain folder: daily backup

## 2026-12-28 22:16 | Antigravity | Add India Sources Health Map (/admin/sources-map) with click-to-copy errors
- Changed: backend/app/api/routes/admin_data_overview.py, frontend/public/india-states.json, frontend/lib/courtCoordinates.ts, frontend/components/admin/IndiaSourcesMap.tsx, frontend/components/IndiaHeatmap.tsx, frontend/app/admin/sources-map/page.tsx, frontend/components/AppShell.tsx, frontend/app/admin/population/page.tsx
- Why: Visualize all 33 court/tribunal sources on an India map with status pins, new-tab source links, and hover-to-inspect / click-to-copy error popovers.
- Verify: `TestClient` `/admin/data-overview/sources-map` (`HTTP 200`, 33 sources), `docker compose up --build -d --no-deps frontend` passed, browser verified `/admin/sources-map` at `1440x900` & `390x844` (light & dark) with 0 errors and 0 overflow.
- Undo: Remove `sources-map` files and revert `admin_data_overview.py`, `AppShell.tsx`, `IndiaHeatmap.tsx`, `population/page.tsx`.
- Risks/unknown: Local `/india-states.json` simplifies polygons to ~436KB for fast client rendering.
- Git: synced to Abhinay-kal/Judicial-Transparency-Delay-Analytics-Platform (main)

## 2026-12-27 18:48 | Antigravity | Use plain requests.get for .gov.in/.nic.in verify=False SSL fallback
- Changed: backend/app/ingestion/pipeline.py
- Why: cloudscraper's SSLContext enables check_hostname=True, raising ValueError when verify=False is passed.
- Verify: `pytest` (44 passed) and targeted SSLError fallback test passed; pushed to main for Render auto-deploy.
- Undo: Revert the requests.get change in backend/app/ingestion/pipeline.py.
- Risks/unknown: Geo-blocked portals still fail fast in 8s from Render's US egress IP.
- Git: synced to Abhinay-kal/Judicial-Transparency-Delay-Analytics-Platform (main)

## 2026-12-27 17:05 | Antigravity | Fix population FAILED status mapping, .gov.in SSL fallback, and parallel sweep
- Changed: backend/app/tasks/population.py, backend/app/api/routes/admin_population.py, backend/app/ingestion/pipeline.py
- Why: Failed fetches were marked SUCCESS, 5 Indian High Courts failed SSL CA verification, and 30s sequential timeouts stalled before tribunal_itat/tribunal_cat.
- Verify: `py_compile`, `pytest` (44 passed), and `_execute_source_run` FAILED status check passed; pushed to main for Render auto-deploy.
- Undo: Revert the 3 backend files.
- Risks/unknown: Geo-blocked portals (e.g., bombayhighcourt.nic.in) still time out from Render's US IP, now failing fast in 8s.
- Git: synced to Abhinay-kal/Judicial-Transparency-Delay-Analytics-Platform (main)

## 2026-12-27 16:28 | Antigravity | Add inline BackgroundTasks fallback for /admin/population without Redis
- Changed: backend/app/tasks/population.py, backend/app/api/routes/admin_population.py, frontend/app/admin/population/page.tsx
- Why: Render Free runs with SKIP_REDIS_WAIT=1 and no Redis/Celery worker, causing POST /admin/population/runs/trigger to fail with HTTP 500.
- Verify: `pytest` (44 passed), TestClient `SKIP_REDIS_WAIT=1` trigger test passed (`mode: inline`), and pushed to main for Render + Vercel deploy.
- Undo: Revert the 3 files or run `npx vercel rollback`.
- Risks/unknown: Inline background sweep runs inside the Render web worker sequentially; long runs are bounded by Render Free's 15m idle/restart window.
- Git: synced to Abhinay-kal/Judicial-Transparency-Delay-Analytics-Platform (main)

## 2026-12-27 16:05 | Antigravity | Apply Gazette & Docket art direction (DESIGN.md) and visual QA fixes
- Changed: DESIGN.md, frontend/app/layout.tsx, frontend/app/globals.css, frontend/tailwind.config.ts, frontend/components/landing/LandingPage.tsx, frontend/components/hub/OverviewView.tsx, frontend/app/hub/page.tsx, frontend/components/DelayBarChart.tsx
- Why: Establish Gazette & Docket visual identity (Newsreader + IBM Plex Sans/Mono, Gazette Indigo #1E3A8A / #60A5FA, Cause-List Docket Ledger) and fix dark-mode contrast, focus rings, X-axis labels, and tab wrapping.
- Verify: `docker compose up --build -d --no-deps frontend` passed; browser QA on `/` and `/hub` at `1440x900` & `390x844` (light & dark) passed with 0 errors and 0 overflow; deployed to `https://www.pendency.in`.
- Undo: Revert the listed files or run `npx vercel rollback`.
- Risks/unknown: Long court names on `Pending Volume by Court` X-axis are abbreviated to 14 chars (`NCLAppellate T`, `HC Andhra Prad`).
- Git: synced to Abhinay-kal/Judicial-Transparency-Delay-Analytics-Platform (main)

## 2026-12-27 15:45 | Antigravity | Add cold-start retry/status banner and Render keep-alive workflow
- Changed: frontend/components/api.ts, frontend/components/landing/LandingPage.tsx, frontend/app/hub/page.tsx, frontend/components/hub/OverviewView.tsx, .github/workflows/keep-alive.yml
- Why: Render Free cold starts (30-50s) caused /hub to show empty skeletons on initial load without retry or status feedback.
- Verify: `docker compose up --build -d --no-deps frontend` passed (`next build`, TS); deployed to `https://www.pendency.in` and verified live data loads on `/hub`.
- Undo: Revert the 4 frontend files and remove `.github/workflows/keep-alive.yml`.
- Risks/unknown: Render Free has 750 instance-hours/month; keep-alive workflow keeps 1 service warm within that quota.
- Git: synced to Abhinay-kal/Judicial-Transparency-Delay-Analytics-Platform (main)

## 2026-12-27 14:15 | Antigravity | Full frontend redesign with Civic Landing Page and semantic design system
- Changed: frontend/tailwind.config.ts, frontend/app/layout.tsx, frontend/app/globals.css, frontend/components/*, frontend/app/*
- Why: Replace legacy light-only styles, emojis, and hardcoded localhost:8000 fetches with a full-bleed `/` landing page, unified semantic tokens, light/dark parity, and `.btn-press` motion rules.
- Verify: `docker compose up --build -d --no-deps frontend` passed (`next build`, `typedRoutes`, TS); browser verified `/`, `/hub`, `/search`, `/analytics`, `/heatmap`, `/open-data`, `/admin/population` in light/dark at `1440x900` & `390x844` with 0 console errors and 0 horizontal overflow.
- Undo: Restore previous `frontend/` files from daily backup.
- Risks/unknown: Secondary sub-routes (`/cases/[id]`, `/judges/[id]`, `/delay-detection`, `/gigs`, `/corrections`, `/admin/corrections`, `/admin/feedback`, `/admin/data-overview`) were compiled by `next build` but not individually opened in the browser.
- Git: plain folder: daily backup

## 2026-12-06 16:32 | Antigravity | Deploy Pendency.in to Neon, Render, Vercel, and configure Cloudflare DNS
- Changed: backend/bootstrap.sh, backend/app/core/rate_limit.py, backend/requirements-render.txt, render.yaml
- Why: Fix Render backend path/Redis startup issues, deploy API to Render Free and frontend to Vercel, and configure pendency.in DNS in Cloudflare.
- Verify: `curl https://pendency-api.onrender.com/health` returned `{"status":"ok"}`; `curl https://pendency-in.vercel.app/hub` returned HTTP 200; Neon DB migrated and populated with live court cases.
- Undo: Revert bootstrap.sh and rate_limit.py edits and remove render.yaml / backend/requirements-render.txt.
- Risks/unknown: Domain India nameservers still need to be switched to blair.ns.cloudflare.com / newt.ns.cloudflare.com for pendency.in to resolve; Render Free sleeps after 15m idle.
- Git: synced to Abhinay-kal/Judicial-Transparency-Delay-Analytics-Platform (main @ 17ab49c)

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

## 2026-12-06 23:07 | Antigravity | Civic Editorial redesign of App Shell and /hub (100% live API data)
- Changed: frontend/tailwind.config.ts, frontend/app/globals.css, frontend/app/layout.tsx, frontend/app/hub/page.tsx, frontend/components/AppShell.tsx, frontend/components/hub/OverviewView.tsx, frontend/components/CommandPalette.tsx, frontend/components/CommandPalette.css, frontend/components/ThemeToggle.tsx, frontend/components/PlainEnglishToggle.tsx
- Why: Replace fictional /hub widgets and cluttered floating chrome with unified AppShell, real IBM Plex fonts, Emil Kowalski motion tokens, and 100% live API data.
- Verify: `docker compose up --build -d --no-deps frontend` (next build + TypeScript passed); browser subagent verified desktop light/dark, live KPIs (135 cases), single ⌘K Command Palette (Escape closes), and mobile drawer.
- Undo: Revert the listed frontend files and rebuild `frontend`.
- Risks/unknown: Individual secondary routes (/cases/[id], /judges/[id], /gigs) still use their existing page layouts inside the new AppShell.
- Git: plain folder: daily backup

## 2026-12-06 17:17 | Antigravity | Fix all code-review findings (H-01..H-05, M-01..M-06, L-01..L-03)
- Changed: backend/app/ingestion/pipeline.py, backend/app/scrapers/base.py, backend/app/utils/pdf_parser.py, backend/app/scrapers/sources/india_sources.py, backend/app/scrapers/sources/supreme_court.py, backend/app/services/normalization.py, backend/app/ingestion/source_specs.py, backend/.dockerignore, docker-compose.yml
- Why: Fix health FSM bypass on fetch errors, Redis rate-limiter TTL race/leak, thread-unsafe cloudscraper session, SSRF href risk, Court/Judge concurrency race, soft-deleted Case resurrection, PDF handle leak, and duplicated PDF scraper code.
- Verify: `pytest -p no:cacheprovider -q tests/test_ingestion.py app/tests/test_ingestion_integration_minimal.py app/tests/test_delay_normalization.py` (49 passed); live verification of 5 sources.
- Undo: Revert the 9 modified files and run `docker compose up -d --remove-orphans`.
- Risks/unknown: Dockerfiles still run as root with system-wide court CA trust; dedicated scrapers still fetch PDFs inside parse() rather than via pipeline callback.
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
