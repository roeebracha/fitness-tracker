#!/usr/bin/env bash
# Bring the Garmin MCP server up for local development.
#
# Single source of truth for the shared secret is backend/.env (gitignored):
#   GARMIN_MCP_URL   - what the Node backend connects to
#   GARMIN_MCP_TOKEN - bearer token the backend sends; the server is started with
#                      the SAME value so the two can never drift apart.
# No secret is stored in this script or anywhere under version control.

set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
ENV_FILE="$REPO_ROOT/backend/.env"
RUN_DIR="$REPO_ROOT/.garmin-mcp"
LOG_FILE="$RUN_DIR/server.log"
PID_FILE="$RUN_DIR/server.pid"
MCP_SPEC="git+https://github.com/Taxuspt/garmin_mcp"

FORCE_REAUTH=0
RESTART=0
for arg in "$@"; do
  case "$arg" in
    --force-reauth) FORCE_REAUTH=1 ;;
    --restart)      RESTART=1 ;;
    --status)       RESTART=-1 ;;
    *) echo "unknown flag: $arg" >&2; exit 2 ;;
  esac
done

mkdir -p "$RUN_DIR"

say()  { printf '%s\n' "$*"; }
fail() { printf 'FAIL: %s\n' "$*" >&2; exit 1; }

# ---------------------------------------------------------------- prerequisites
command -v uvx  >/dev/null 2>&1 || fail "uvx not found. Install uv: https://docs.astral.sh/uv/"
command -v curl >/dev/null 2>&1 || fail "curl not found."
[ -f "$ENV_FILE" ] || fail "missing $ENV_FILE"

# ------------------------------------------------------- read config from .env
# Parsed with python so quoting/spacing in .env is handled the same way dotenv
# handles it, rather than sourcing the file into this shell.
read_env() {
  python3 - "$ENV_FILE" "$1" <<'PY'
import sys
path, key = sys.argv[1], sys.argv[2]
for line in open(path, encoding="utf-8"):
    line = line.strip()
    if not line or line.startswith("#") or "=" not in line:
        continue
    k, v = line.split("=", 1)
    if k.strip() == key:
        print(v.strip().strip('"').strip("'"))
        break
PY
}

TOKEN="$(read_env GARMIN_MCP_TOKEN)"
URL="$(read_env GARMIN_MCP_URL)"

[ -n "$URL" ] || fail "GARMIN_MCP_URL is not set in backend/.env"
if [ -z "$TOKEN" ] || [ "$TOKEN" = "change-me" ] || [ "$TOKEN" = "MY_TOKEN" ]; then
  fail "GARMIN_MCP_TOKEN in backend/.env is empty or still a placeholder.
      Set it to a real dev secret, e.g.:  openssl rand -hex 24
      Then re-run. The server and the backend both read this one value."
fi

# Derive host/port from the URL the backend actually uses, so the server always
# listens exactly where the backend is pointed.
eval "$(python3 - "$URL" <<'PY'
import sys
from urllib.parse import urlparse
u = urlparse(sys.argv[1])
print(f"HOST={u.hostname or '127.0.0.1'}")
print(f"PORT={u.port or 8000}")
PY
)"
BASE="http://$HOST:$PORT"

# ------------------------------------------------------------------- probes
# 200 => server up AND our token is accepted. 401 => up but token mismatch.
probe_auth() {
  curl -s -o /dev/null -m 10 -w '%{http_code}' \
    -X POST "$BASE/mcp" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -H "Accept: application/json, text/event-stream" \
    -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"garmin-up","version":"1.0"}}}' \
    2>/dev/null
}
probe_health() { curl -s -o /dev/null -m 5 -w '%{http_code}' "$BASE/healthz" 2>/dev/null; }

port_pid() { lsof -nP -iTCP:"$PORT" -sTCP:LISTEN -t 2>/dev/null | head -1; }

report_ready() {
  say ""
  say "READY — Garmin MCP is serving at $BASE/mcp"
  say "  backend/.env is already pointed here; nothing else to configure."
  say "  logs:  $LOG_FILE"
  say "  stop:  kill \$(cat $PID_FILE)"
}

# ------------------------------------------------------------------- status only
if [ "$RESTART" = "-1" ]; then
  code="$(probe_auth)"
  case "$code" in
    200) say "up + authenticated ($BASE/mcp)"; exit 0 ;;
    401) say "up but TOKEN MISMATCH — server was started with a different secret than backend/.env. Re-run with --restart."; exit 1 ;;
    000) say "not running"; exit 1 ;;
    *)   say "unexpected HTTP $code from $BASE/mcp"; exit 1 ;;
  esac
fi

# --------------------------------------------------- reuse / restart / clean up
say "==> Checking $BASE"
code="$(probe_auth)"

if [ "$code" = "200" ] && [ "$RESTART" = "0" ]; then
  say "    already running and our token is accepted — reusing it."
  report_ready
  exit 0
fi

if [ "$code" = "401" ] || [ "$RESTART" = "1" ] || { [ -n "$(port_pid)" ] && [ "$code" != "200" ]; }; then
  existing="$(port_pid)"
  if [ -n "$existing" ]; then
    [ "$code" = "401" ] && say "    port $PORT is held by a server using a DIFFERENT token — replacing it."
    [ "$code" = "401" ] || say "    stopping existing server on port $PORT (pid $existing)."
    kill "$existing" 2>/dev/null
    for _ in $(seq 1 20); do
      [ -z "$(port_pid)" ] && break
      sleep 0.25
    done
    [ -n "$(port_pid)" ] && kill -9 "$(port_pid)" 2>/dev/null
    sleep 0.5
  fi
fi

# ------------------------------------------------------- Garmin Connect tokens
# This is the watch/account auth and is completely separate from the bearer
# token above. Tokens live in ~/.garminconnect and are reused until they expire.
say "==> Garmin Connect authentication"
if [ "$FORCE_REAUTH" = "1" ]; then
  say "    --force-reauth: generating new Garmin tokens."
  uvx --python 3.12 --from "$MCP_SPEC" garmin-mcp-auth --force-reauth \
    || fail "Garmin re-authentication failed."
else
  # Run attached, not captured: when the stored tokens are missing or expired
  # this prompts for email / password / MFA, and those prompts have to reach
  # the terminal.
  uvx --python 3.12 --from "$MCP_SPEC" garmin-mcp-auth \
    || fail "Garmin authentication failed. If your credentials changed, re-run with --force-reauth."
fi

# ------------------------------------------------------------- start the server
say "==> Starting MCP server on $HOST:$PORT"
: > "$LOG_FILE"
GARMIN_MCP_TRANSPORT=streamable-http \
GARMIN_MCP_HTTP_TOKEN="$TOKEN" \
GARMIN_MCP_HOST="$HOST" \
GARMIN_MCP_PORT="$PORT" \
  nohup uvx --python 3.12 --from "$MCP_SPEC" garmin-mcp >>"$LOG_FILE" 2>&1 &
server_pid=$!
echo "$server_pid" > "$PID_FILE"
say "    pid $server_pid, logs -> $LOG_FILE"

# ------------------------------------------------------------------ wait ready
say "==> Waiting for the server to accept authenticated requests"
for i in $(seq 1 60); do
  if ! kill -0 "$server_pid" 2>/dev/null; then
    say ""
    say "--- last 30 log lines ---"
    tail -30 "$LOG_FILE"
    fail "server process exited during startup."
  fi
  code="$(probe_auth)"
  case "$code" in
    200) report_ready; exit 0 ;;
    401) fail "server is up but rejected our token — unexpected, since both sides read backend/.env. Check $LOG_FILE." ;;
  esac
  sleep 1
done

say ""
say "--- last 30 log lines ---"
tail -30 "$LOG_FILE"
health="$(probe_health)"
fail "timed out after 60s (health=$health, mcp=$code)."
