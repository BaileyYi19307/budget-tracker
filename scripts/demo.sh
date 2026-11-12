#!/usr/bin/env bash
# Start a local Research Budget Planner demo with sample projects.
# Usage: pnpm demo
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# Homebrew Postgres refuses to start when the shell locale is unset or invalid.
export LC_ALL=C
export LANG=C

if ! command -v pnpm >/dev/null 2>&1; then
  echo "pnpm is required. Install it with: npm install -g pnpm" >&2
  exit 1
fi

if [[ -x /opt/homebrew/opt/postgresql@18/bin/initdb ]]; then
  PG_BIN="/opt/homebrew/opt/postgresql@18/bin"
elif [[ -x /usr/local/opt/postgresql@18/bin/initdb ]]; then
  PG_BIN="/usr/local/opt/postgresql@18/bin"
elif [[ -x /opt/homebrew/opt/postgresql@16/bin/initdb ]]; then
  PG_BIN="/opt/homebrew/opt/postgresql@16/bin"
elif command -v initdb >/dev/null 2>&1; then
  PG_BIN="$(dirname "$(command -v initdb)")"
else
  echo "PostgreSQL is required. Install it with: brew install postgresql@18" >&2
  exit 1
fi

DATA="$ROOT/.demo-data/pg"
SOCKET_DIR="$ROOT/.demo-data"
PG_PORT=5433
API_PORT=8080
WEB_PORT=5173
export DATABASE_URL="postgresql://${USER}@127.0.0.1:${PG_PORT}/budget_tracker"

mkdir -p "$SOCKET_DIR"

if [[ ! -d "$DATA" ]]; then
  echo "Creating a local demo database..."
  "$PG_BIN/initdb" -D "$DATA" -U "$USER" -A trust --locale=C >/dev/null
fi

if ! "$PG_BIN/pg_isready" -h 127.0.0.1 -p "$PG_PORT" >/dev/null 2>&1; then
  "$PG_BIN/pg_ctl" -D "$DATA" -l "$SOCKET_DIR/pg.log" -o "-p ${PG_PORT} -k ${SOCKET_DIR}" start
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    "$PG_BIN/pg_isready" -h 127.0.0.1 -p "$PG_PORT" >/dev/null 2>&1 && break
    sleep 0.3
  done
fi

"$PG_BIN/psql" -h 127.0.0.1 -p "$PG_PORT" -d postgres -v ON_ERROR_STOP=1 -c \
  "SELECT 1 FROM pg_database WHERE datname = 'budget_tracker'" | grep -q 1 \
  || "$PG_BIN/createdb" -h 127.0.0.1 -p "$PG_PORT" budget_tracker

echo "Applying schema..."
pnpm --filter @workspace/db run push-force

# Sample projects are opt-in so a wiped DB stays empty for real data.
if [[ "${SEED_DEMO:-}" == "1" ]]; then
  echo "Loading sample projects..."
  "$PG_BIN/psql" -h 127.0.0.1 -p "$PG_PORT" -d budget_tracker -v ON_ERROR_STOP=1 -f "$ROOT/scripts/seed-demo.sql" >/dev/null
fi

cleanup() {
  if [[ -n "${API_PID:-}" ]]; then kill "$API_PID" 2>/dev/null || true; fi
  if [[ -n "${WEB_PID:-}" ]]; then kill "$WEB_PID" 2>/dev/null || true; fi
  "$PG_BIN/pg_ctl" -D "$DATA" stop -m fast >/dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

echo "Starting API on port ${API_PORT}..."
PORT="$API_PORT" pnpm --filter @workspace/api-server run dev >"$SOCKET_DIR/api.log" 2>&1 &
API_PID=$!

for _ in $(seq 1 60); do
  if curl -sf "http://127.0.0.1:${API_PORT}/api/healthz" >/dev/null 2>&1; then
    break
  fi
  if ! kill -0 "$API_PID" 2>/dev/null; then
    echo "API failed to start. Last log lines:" >&2
    tail -n 40 "$SOCKET_DIR/api.log" >&2 || true
    exit 1
  fi
  sleep 1
done

if ! curl -sf "http://127.0.0.1:${API_PORT}/api/healthz" >/dev/null 2>&1; then
  echo "API did not become ready. Last log lines:" >&2
  tail -n 40 "$SOCKET_DIR/api.log" >&2 || true
  exit 1
fi

echo "Starting the planner at http://localhost:${WEB_PORT}"
PORT="$WEB_PORT" BASE_PATH="/" API_PROXY_TARGET="http://127.0.0.1:${API_PORT}" \
  pnpm --filter @workspace/budget-planner run dev
