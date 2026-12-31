# syntax=docker/dockerfile:1
# Build context: the repo root (pnpm workspace), see docker-compose.yml.
FROM node:24-alpine AS base
RUN npm i -g pnpm@12
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
COPY packages/contracts/package.json packages/contracts/
# `--filter @thera/web...` includes the workspace packages the web depends on: @thera/contracts
# (its schemas run in the browser) and @thera/api, whose source `next build` type-checks for `AppRouter`.
RUN pnpm install --frozen-lockfile --filter @thera/web...

FROM deps AS build
COPY packages/contracts packages/contracts
COPY apps/api apps/api
COPY apps/web apps/web
# NEXT_PUBLIC_* values are inlined into the client bundle at build time.
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_SENTRY_DSN
ARG NEXT_PUBLIC_POSTHOG_KEY
ARG NEXT_PUBLIC_POSTHOG_HOST
# Sentry source-map upload; leave unset to skip it. The token is a build secret so it never lands in image layers.
ARG SENTRY_ORG
ARG SENTRY_PROJECT
ENV NEXT_TELEMETRY_DISABLED=1
# Contracts first: production builds load it from its compiled `dist/`. Its own step, so the
# Sentry secret is only mounted for the web build.
RUN pnpm --filter @thera/contracts build
RUN --mount=type=secret,id=SENTRY_AUTH_TOKEN,env=SENTRY_AUTH_TOKEN pnpm --filter @thera/web build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
RUN addgroup -S nextjs && adduser -S nextjs -G nextjs
# The standalone output mirrors the workspace layout (outputFileTracingRoot is the repo root),
# so the server lives at apps/web/server.js. It doesn't copy static assets or public/ itself.
COPY --from=build --chown=nextjs:nextjs /app/apps/web/.next/standalone ./
COPY --from=build --chown=nextjs:nextjs /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=nextjs:nextjs /app/apps/web/public ./apps/web/public
USER nextjs
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
