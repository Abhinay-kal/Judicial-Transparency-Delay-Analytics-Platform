---
title: Pendency.in API
emoji: ⚖️
colorFrom: indigo
colorTo: blue
sdk: docker
app_port: 7860
pinned: false
---

# Pendency.in Backend API (Hugging Face Spaces)

FastAPI backend for **Pendency.in** (`https://pendency.in`).

## Required Space Secrets
Set these in **Space Settings → Variables and secrets**:
- `DATABASE_URL` — Neon Postgres connection string (`postgresql+psycopg2://...`)

## Recommended Space Variables
- `CORS_ALLOWED_ORIGINS` = `https://pendency.in,https://www.pendency.in`
- `PUBLIC_SITE_URL` = `https://pendency.in`
- `APP_ENV` = `production`
- `APP_DEBUG` = `false`
- `SKIP_REDIS_WAIT` = `1`
- `CACHE_WARMUP_ENABLED` = `false`
- `AUTO_SEED_DB` = `false`

## Deploying from `backend/`
Copy `backend/` contents alongside this `README.md` and `Dockerfile` into the Hugging Face Space repository (or push via `huggingface_hub` / Git).
