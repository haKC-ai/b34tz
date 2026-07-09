# Claude Code Instructions

## Project

b34tz: self-hosted companion for the teenage engineering EP-133 K.O. II and EP-136 K.O.-sidekick. Firmware tracking, AI beat briefs, and a saved-brief crate. Fastify server shells out to the Claude Code CLI on the logged-in subscription account (no API key) and persists state by committing JSON files back to this repo via the GitHub Contents API.

## Development

```bash
pnpm install    # Install dependencies
pnpm dev        # Development server
pnpm test       # Run tests
pnpm lint       # Lint code
pnpm build      # Production build
```

## Conventions

- TypeScript strict mode
- ESM modules
- Conventional commits: `type(scope): description`
- Tests alongside source files or in `tests/` directory

## Key Files

- `apps/server/src/index.js`: Fastify app, all API routes
- `apps/server/src/gitstore.js`: local write + GitHub Contents API persistence
- `apps/server/src/anthropic.js`: Claude CLI wrapper, prompts, JSON parse helper
- `apps/server/src/cratename.js`: crate filename generation and validation
- `apps/web/src/App.jsx`: entire frontend UI
- `data/firmware.json`: firmware state (seeded, then updated by checks)
- `crate/`: saved beat briefs, one JSON file each

## Do Not

- Add AI co-author attribution to commits
- Commit secrets or credentials
- Skip pre-commit hooks
