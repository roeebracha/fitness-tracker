#!/usr/bin/env bash
# Stop the Garmin MCP dev server started by garmin-up.sh.
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
PID_FILE="$REPO_ROOT/.garmin-mcp/server.pid"

if [ ! -f "$PID_FILE" ]; then
  echo "no pid file at $PID_FILE — nothing recorded as running."
  exit 0
fi

pid="$(cat "$PID_FILE")"
if kill -0 "$pid" 2>/dev/null; then
  kill "$pid" 2>/dev/null
  for _ in $(seq 1 20); do
    kill -0 "$pid" 2>/dev/null || break
    sleep 0.25
  done
  kill -0 "$pid" 2>/dev/null && kill -9 "$pid" 2>/dev/null
  echo "stopped Garmin MCP server (pid $pid)."
else
  echo "pid $pid is not running; clearing stale pid file."
fi
rm -f "$PID_FILE"
