# Architecture

## Overview

b34tz is a single-process web app: one Fastify server exposes the JSON API and, in production, serves the built React frontend on the same port. Anthropic API calls happen only server-side. Persistent state (saved beat briefs, firmware versions) lives as JSON files in this repo, written to the local working tree and committed back through the GitHub Contents API.

## Directory Structure

```
b34tz/
  apps/
    server/        # Fastify API, Anthropic client, GitHub persistence
      src/
      test/
    web/           # Vite + React 18 frontend
      public/      # Vendored logo / favicon
      src/
  crate/           # Saved beat briefs, one JSON file each (repo as database)
  data/            # firmware.json seed and live state
  docs/            # Documentation
  .github/         # Workflows and governance
```

## Data Flow

1. Browser calls `/api/*` (proxied by Vite in dev, same origin in production).
2. `POST /api/brief` and `POST /api/firmware/check` call the Anthropic messages API server-side, rate limited to 10/min with prompts capped at 500 chars. Prompt bodies and keys are never logged.
3. Crate and firmware writes land in the local working tree first, then commit to `CRATE_REPO` via the GitHub Contents API authored as Corian Kennedy.
4. On boot the server hydrates state from the GitHub Contents API and falls back to local files when offline or when `GITHUB_TOKEN` is unset. Reads are served from memory afterward.

## Key Decisions

| Decision | Rationale | Date |
|----------|-----------|------|
| Repo as database | Briefs are small JSON documents; committing them gives history, backup, and review for free with zero extra infra | 2026-07-09 |
| Server-side Anthropic proxy | Keeps the API key out of the browser, enables rate limiting and prompt caps | 2026-07-09 |
| Single process, single port | One Fastify instance serves API and static frontend; trivial to self-host | 2026-07-09 |
| Graceful sync degradation | Missing `GITHUB_TOKEN` switches to local persistence with a visible badge instead of failing | 2026-07-09 |

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 22 |
| Language | JavaScript (ESM) |
| Backend | Fastify 5 |
| Frontend | React 18 + Vite 6 |
| Database | GitHub Contents API + local JSON files |
| Testing | node:test |
