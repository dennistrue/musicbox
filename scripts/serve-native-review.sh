#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
EXPORT_DIR="$ROOT/docs/native-review-exports/latest"
PORT="${PORT:-4821}"
PID_FILE="$ROOT/.tmp/native-review-serve.pid"
LOG_FILE="$ROOT/.tmp/native-review-serve.log"

"$ROOT/scripts/export-native-review.sh"

mkdir -p "$ROOT/.tmp"

if [[ -f "$PID_FILE" ]]; then
  OLD_PID="$(cat "$PID_FILE")"
  if kill -0 "$OLD_PID" >/dev/null 2>&1; then
    kill "$OLD_PID" >/dev/null 2>&1 || true
  fi
  rm -f "$PID_FILE"
fi

if lsof -ti tcp:"$PORT" >/dev/null 2>&1; then
  lsof -ti tcp:"$PORT" | xargs kill >/dev/null 2>&1 || true
  sleep 1
fi

nohup python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$EXPORT_DIR" </dev/null >"$LOG_FILE" 2>&1 &
SERVER_PID=$!
disown "$SERVER_PID" 2>/dev/null || true
echo "$SERVER_PID" >"$PID_FILE"

sleep 1

if ! kill -0 "$SERVER_PID" >/dev/null 2>&1; then
  echo "Native review server failed to stay running." >&2
  [[ -f "$LOG_FILE" ]] && tail -n 40 "$LOG_FILE" >&2
  exit 1
fi

TAILSCALE_IP="$(tailscale ip -4 | head -n 1)"
URL="http://$TAILSCALE_IP:$PORT/index.html"

echo "Native review server running:"
echo "  $URL"
echo "PID: $SERVER_PID"
echo "Log: $LOG_FILE"
