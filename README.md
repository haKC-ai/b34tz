<p align="center">
  <img src="apps/web/public/haKCai_logo_magma.png" alt="haKC.ai" width="420" />
</p>

<h1 align="center">b34tz</h1>

<p align="center"><strong>Self-hosted companion for the teenage engineering EP-133 K.O. II and EP-136 K.O.-sidekick.</strong></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT"></a>
  <a href="https://github.com/haKC-ai/b34tz/actions/workflows/ci.yml"><img src="https://github.com/haKC-ai/b34tz/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/haKC-ai/b34tz/actions/workflows/security.yml"><img src="https://github.com/haKC-ai/b34tz/actions/workflows/security.yml/badge.svg" alt="Security"></a>
</p>

---

## Table of Contents

- [About](#about)
- [Prerequisites](#prerequisites)
- [Install](#install)
- [Usage](#usage)
- [Architecture](#architecture)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)
- [Author](#author)

## About

b34tz tracks firmware for both K.O. devices, turns a vibe prompt into a concrete beat brief scoped to this exact hardware, and keeps a crate of saved briefs. Anthropic calls run server-side so the API key never reaches the browser. Crate and firmware state persist as JSON files committed back to this repo through the GitHub Contents API, so the repo itself is the database. Without a GitHub token it degrades to local-only persistence and shows a "repo sync off" badge.

## Prerequisites

- **Node.js 22+**
- **pnpm 9+**
- An Anthropic API key
- Optional: a GitHub fine-grained PAT for repo-backed persistence
- Optional: Docker with the compose plugin for the container path

## Install

```bash
git clone https://github.com/haKC-ai/b34tz.git
cd b34tz
pnpm install
cp .env.example .env   # then fill in your keys
```

## Usage

### Environment

| Variable | Required | Purpose |
|----------|----------|---------|
| `ANTHROPIC_API_KEY` | yes | Server-side calls for beat briefs and firmware checks |
| `GITHUB_TOKEN` | no | Commits crate and firmware writes back to the repo. Without it the app runs local-only and shows "repo sync off" |
| `CRATE_REPO` | yes | Repo used as the datastore, default `haKC-ai/b34tz` |
| `CRATE_BRANCH` | no | Branch for datastore commits, default `main` |
| `PORT` | no | Listen port, default `3434` |

The PAT must be fine-grained and scoped to contents read/write on `haKC-ai/b34tz` only. Don't use a classic token or anything with broader reach.

### Run with pnpm

```bash
pnpm dev     # Vite dev server + Fastify API, proxied together
pnpm test    # Server unit tests
pnpm lint    # ESLint
pnpm build   # Build the frontend
pnpm start   # Production: Fastify serves the built frontend and the API on one port
```

### Run with Docker Compose

```bash
docker compose up -d --build
```

One service, reads `.env`, listens on port 3434, restarts unless stopped.

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed architecture documentation.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## Security

See [.github/SECURITY.md](.github/SECURITY.md) for our security policy.

## License

[MIT](LICENSE) - Copyright (c) 2026 Corian Kennedy

## Author

**Corian Kennedy** / [haKC.ai](https://github.com/haKC-ai)

- GitHub: [@NoDataFound](https://github.com/NoDataFound)
- Contact: see [SECURITY.md](.github/SECURITY.md) and [SUPPORT.md](.github/SUPPORT.md)
