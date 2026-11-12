#!/usr/bin/env bash
# Run the offline Electron Budget Planner against the Vite UI (macOS/Linux dev).
# Usage: pnpm desktop
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

export DESKTOP_API_PORT="${DESKTOP_API_PORT:-17832}"
export PORT="${PORT:-5173}"
export BASE_PATH="${BASE_PATH:-/}"
export API_PROXY_TARGET="http://127.0.0.1:${DESKTOP_API_PORT}"
export DESKTOP_RENDERER_URL="http://127.0.0.1:${PORT}"

if ! command -v pnpm >/dev/null 2>&1; then
  echo "pnpm is required" >&2
  exit 1
fi

pnpm --filter @workspace/budget-desktop run make:sample

cleanup() {
  if [[ -n "${VITE_PID:-}" ]]; then kill "$VITE_PID" 2>/dev/null || true; fi
}
trap cleanup EXIT INT TERM

echo "Starting Vite UI on ${DESKTOP_RENDERER_URL} (API proxy → ${API_PROXY_TARGET})"
PORT="$PORT" BASE_PATH="$BASE_PATH" API_PROXY_TARGET="$API_PROXY_TARGET" \
  pnpm --filter @workspace/budget-planner run dev >"$ROOT/.demo-data/desktop-vite.log" 2>&1 &
VITE_PID=$!

for _ in $(seq 1 60); do
  if curl -sf "http://127.0.0.1:${PORT}/" >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

if ! curl -sf "http://127.0.0.1:${PORT}/" >/dev/null 2>&1; then
  echo "Vite failed to start. See .demo-data/desktop-vite.log" >&2
  exit 1
fi

echo "Starting Electron Budget Planner"
cd "$ROOT/artifacts/budget-desktop"
exec pnpm exec electron .
