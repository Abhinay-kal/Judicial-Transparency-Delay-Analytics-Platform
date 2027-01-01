#!/usr/bin/env sh
set -eu

APP_DIR="$(cd "$(dirname "$0")" && pwd)"

log() {
  echo "[bootstrap] $*"
}

fail() {
  log "ERROR: $*"
  exit 1
}

on_exit() {
  status="$?"
  if [ "$status" -ne 0 ]; then
    log "bootstrap failed with exit code $status"
  fi
}

trap on_exit EXIT

if [ -z "${DATABASE_URL:-}" ]; then
  fail "DATABASE_URL is not set"
fi

SKIP_REDIS_WAIT="${SKIP_REDIS_WAIT:-0}"

if [ "$SKIP_REDIS_WAIT" != "1" ]; then
  if [ -z "${CELERY_BROKER_URL:-}" ]; then
    fail "CELERY_BROKER_URL is not set"
  fi

  if [ -z "${REDIS_CACHE_URL:-}" ]; then
    fail "REDIS_CACHE_URL is not set"
  fi
fi

log "Waiting for Postgres${SKIP_REDIS_WAIT:+ (SKIP_REDIS_WAIT=$SKIP_REDIS_WAIT)}"
PYTHONPATH="$APP_DIR" python - <<'PY'
import os
import socket
import time
from urllib.parse import urlparse

from sqlalchemy import create_engine, text


def wait_for_redis(url: str, timeout_seconds: int = 90) -> None:
    parsed = urlparse(url)
    host = parsed.hostname or "redis"
    port = parsed.port or 6379
    deadline = time.time() + timeout_seconds

    while time.time() < deadline:
        try:
            with socket.create_connection((host, port), timeout=2):
                return
        except OSError:
            time.sleep(2)
    raise SystemExit(f"Redis not reachable at {host}:{port}")


def wait_for_db(url: str, timeout_seconds: int = 120) -> None:
    deadline = time.time() + timeout_seconds
    while time.time() < deadline:
        try:
            engine = create_engine(url, pool_pre_ping=True)
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            return
        except Exception:
            time.sleep(2)
    raise SystemExit("Postgres did not become ready in time")


def ensure_alembic_table_capacity(url: str) -> None:
    engine = create_engine(url, pool_pre_ping=True)
    with engine.begin() as conn:
        conn.execute(text("CREATE TABLE IF NOT EXISTS alembic_version (version_num VARCHAR(64) NOT NULL PRIMARY KEY)"))
        conn.execute(text("ALTER TABLE alembic_version ALTER COLUMN version_num TYPE VARCHAR(64)"))


if os.environ.get("SKIP_REDIS_WAIT", "0") != "1":
    wait_for_redis(os.environ["CELERY_BROKER_URL"])
    wait_for_redis(os.environ["REDIS_CACHE_URL"])
wait_for_db(os.environ["DATABASE_URL"])
ensure_alembic_table_capacity(os.environ["DATABASE_URL"])
print("Dependencies are ready")
PY

log "Running migrations"
PYTHONPATH="$APP_DIR" alembic -c "$APP_DIR/alembic.ini" upgrade head

case "${AUTO_SEED_DB:-0}" in
  1|true|TRUE|True)
    log "Hydrating database via seed script"
    PYTHONPATH="$APP_DIR" python "$APP_DIR/scripts/seed.py"
    log "Database hydration complete"
    ;;
  *)
    log "AUTO_SEED_DB not enabled; skipping seed hydration"
    ;;
esac

if [ "${BOOTSTRAP_ONLY:-0}" = "1" ]; then
  log "BOOTSTRAP_ONLY=1 set; exiting after bootstrap"
  exit 0
fi

if [ -d "$APP_DIR/certs" ] && [ -z "${REQUESTS_CA_BUNDLE:-}" ]; then
  CA_BUNDLE="/tmp/pendency-ca-bundle.pem"
  python - "$APP_DIR/certs" "$CA_BUNDLE" <<'PY'
import glob
import os
import sys

certs_dir, out_path = sys.argv[1], sys.argv[2]
crt_files = sorted(glob.glob(os.path.join(certs_dir, "*.crt")))
if crt_files:
    base = ""
    try:
        import certifi
        with open(certifi.where(), "r", encoding="utf-8") as fh:
            base = fh.read()
    except Exception:
        pass
    parts = [base] if base else []
    for crt in crt_files:
        with open(crt, "r", encoding="utf-8") as fh:
            parts.append(fh.read())
    with open(out_path, "w", encoding="utf-8") as out:
        out.write("\n".join(parts) + "\n")
    print(f"[bootstrap] Built CA bundle with {len(crt_files)} court cert(s)")
PY
  if [ -f "$CA_BUNDLE" ]; then
    export REQUESTS_CA_BUNDLE="$CA_BUNDLE"
    export SSL_CERT_FILE="$CA_BUNDLE"
  fi
fi

log "Starting backend API"
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}" --proxy-headers --forwarded-allow-ips='*'
