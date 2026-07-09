# AI Agent Instructions

## Project Context

b34tz is a self-hosted companion app for the teenage engineering EP-133 K.O. II and EP-136 K.O.-sidekick: firmware tracking, AI-generated beat briefs, and a crate of saved briefs. Node 22, pnpm workspaces, Fastify server, Vite + React 18 frontend. State persists as JSON committed to this repo through the GitHub Contents API.

## Security Rules

- Never commit credentials, tokens, or secrets
- Validate all user input at system boundaries
- Use parameterized queries for database access
- Follow the principle of least privilege
- Flag any security concerns immediately

## Code Quality

- Follow the existing code style and conventions
- Write tests for new functionality
- Use conventional commit messages
- Keep PRs focused and under 400 lines when possible
- Run `pnpm lint` and `pnpm test` before committing

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for system architecture.

## Do Not

- Add dependencies without checking for CVEs and last commit date
- Refactor code that is not related to the current task
- Commit to main directly
- Skip tests or linting
