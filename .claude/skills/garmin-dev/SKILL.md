---
name: garmin-dev
description: Bring the Garmin MCP server up for local development in one step — verify or refresh Garmin Connect authentication, start the streamable-http server on the host/port the Node backend is pointed at, and confirm it accepts authenticated requests. Use when the user wants to start, restart, re-authenticate, or check the Garmin MCP server, or when Garmin-backed endpoints fail with 401 / connection refused.
---

# Garmin dev server

One command brings up everything the backend needs to talk to Garmin, so development
can proceed without touching the MCP server by hand.

## Run it

```bash
.claude/skills/garmin-dev/scripts/garmin-up.sh
```

Flags:

| Flag | Use it when |
| --- | --- |
| *(none)* | Normal start. Reuses a healthy server if one is already up. |
| `--restart` | Force a fresh server process. |
| `--force-reauth` | Garmin credentials changed, or stored tokens are rejected. Prompts for email / password / MFA. |
| `--status` | Check only — report state and exit without changing anything. |

`--force-reauth` is interactive, so run it in the foreground and let the user type.

On success the script prints `READY` and the server URL. Report that plainly and
stop — nothing further is needed.

## The two separate authorizations

Confusing these is the usual cause of a failed startup, so keep them distinct:

1. **Garmin Connect account auth** — tokens in `~/.garminconnect`, created by
   `garmin-mcp-auth`. Reused until they expire. A failure here is about Garmin
   credentials, and `--force-reauth` is the fix.
2. **The MCP server's own HTTP bearer token** — the server rejects any request to
   `/mcp` without `Authorization: Bearer <GARMIN_MCP_HTTP_TOKEN>`. A failure here
   is a 401 and has nothing to do with Garmin.

A valid Garmin login does **not** prevent a 401. The log line
`Garmin Connect client initialized successfully` only confirms (1).

## Where the secret lives

`backend/.env` is the single source of truth and is gitignored:

- `GARMIN_MCP_URL` — what the backend connects to; the script derives the listen
  host and port from it.
- `GARMIN_MCP_TOKEN` — the bearer token the backend sends. The script starts the
  server with this same value as `GARMIN_MCP_HTTP_TOKEN`.

Because both sides read one value, they cannot drift apart. **Never write the token
into this skill, the script, a committed file, or chat output.** If it is missing or
still a placeholder, the script stops and asks for a real one
(`openssl rand -hex 24`) rather than inventing a default.

## Diagnosing a 401

`--status` distinguishes the cases directly:

- **`up but TOKEN MISMATCH`** — a server is running with a different secret than
  `backend/.env`. Run `--restart`; the script replaces that process.
- **`not running`** — nothing is listening. Run the script with no flags.
- **`up + authenticated`** — the MCP layer is fine. The fault is elsewhere; look at
  `backend/services/garminMcp.js` and its callers.

## Verifying by hand

The readiness check the script uses is an MCP `initialize` handshake — `200` means
up *and* the token is accepted, `401` means a token mismatch. `/healthz` and
`/readyz` are open and prove only that the process is listening, so they cannot
detect a mismatch.

## Server lifecycle

Runtime state lives in `.garmin-mcp/` (gitignored): `server.log` and `server.pid`.
Check the log first when startup fails; the script prints its last 30 lines on
failure. To stop: `.claude/skills/garmin-dev/scripts/garmin-down.sh`.
