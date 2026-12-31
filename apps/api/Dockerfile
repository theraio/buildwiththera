# syntax=docker/dockerfile:1
# Build context: the repo root (pnpm workspace), see docker-compose.yml.
FROM node:24-alpine AS base
RUN npm i -g pnpm@12
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY packages/contracts/package.json packages/contracts/

# `--filter @thera/api...` includes the workspace packages the API depends on (@thera/contracts),
# and builds them first.
FROM base AS build
RUN pnpm install --frozen-lockfile --filter @thera/api...
COPY packages/contracts packages/contracts
COPY apps/api apps/api
RUN pnpm --filter @thera/api... build

# Production dependencies only, without drizzle-kit, TypeScript or Vitest.
FROM base AS prod-deps
RUN pnpm install --frozen-lockfile --prod --filter @thera/api...

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
RUN adduser -S -u 10001 api
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=prod-deps /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=prod-deps /app/packages/contracts/node_modules ./packages/contracts/node_modules
COPY --from=build /app/packages/contracts/package.json ./packages/contracts/
COPY --from=build /app/packages/contracts/dist ./packages/contracts/dist
COPY --from=build /app/apps/api/package.json ./apps/api/
COPY --from=build /app/apps/api/dist ./apps/api/dist
WORKDIR /app/apps/api
USER api
EXPOSE 3001
CMD ["node", "dist/main.js"]
