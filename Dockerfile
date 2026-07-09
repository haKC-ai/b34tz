FROM node:22-slim AS build
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile
COPY apps ./apps
RUN pnpm build
RUN pnpm --filter @b34tz/server deploy --prod /srv/server

FROM node:22-slim
ENV NODE_ENV=production PORT=3434
RUN npm install -g @anthropic-ai/claude-code
WORKDIR /app
COPY --from=build --chown=node:node /srv/server/node_modules ./node_modules
COPY --from=build --chown=node:node /app/apps/server/src ./apps/server/src
COPY --from=build --chown=node:node /app/apps/web/dist ./apps/web/dist
COPY --chown=node:node data ./data
COPY --chown=node:node crate ./crate
USER node
EXPOSE 3434
CMD ["node", "apps/server/src/index.js"]
