# Subtask 2 — Scaffold `apps/api`, `packages/contracts`, Postgres and the web proxies

Phase 1 · SDD: [Architecture](../SDD.md#architecture), [Integration Points](../SDD.md#integration-points)

#### Context

Base of phase 1: the API service, shared contracts and database every feature builds on.

#### What to implement

- `apps/api` laid out like alfred: `src/main.ts`, `server.ts` (Hono, `secureHeaders`, `bodyLimit`, `/health`), `trpc/` (`trpc.ts`, `context.ts`, `root-router.ts` exported as `./trpc`), `db/client.ts`, `drizzle.config.ts`, `Dockerfile` (build + production stages), eslint, vitest.
- Move the `health` and `me` routers from `apps/web/widgets/trpc/server` into the API and delete that folder. Retype `widgets/trpc/client` against `@thera/api/trpc`.
- `packages/contracts` with `common/` error keys.
- Compose: `api` (healthcheck on `/health`, internal only, alias `thera-api`), `migrate` (from the build stage), `db` (`postgres:18`, loopback only, external `thera_db-data` volume).
- Web: `app/api/trpc/[...trpc]/route.ts`, `app/api/auth/[...all]/route.ts`, `app/api/health/route.ts`, forwarding to `API_URL` like alfred's `widgets/auth/route-handler`.

#### Where

`apps/api/**`, `packages/contracts/**`, `apps/web/app/api/**`, `apps/web/widgets/trpc/**`, `docker-compose.yml`, `.env.example`.

#### Acceptance criteria

- [ ] `docker compose up` starts `db` → `migrate` → `api` (healthy) → `web`.
- [ ] `GET /api/health` on the web returns the API's health response.
- [ ] `trpc.health` works from the browser through the web proxy.
- [ ] `api` and `db` publish no public port.

#### Out of scope

Auth providers and domain tables.

#### Depends on

Subtask 1 — Split the repo into a pnpm monorepo with `apps/web`

#### Technical notes

Copy alfred's error formatter (no stack traces, error keys). Name the volume explicitly and mark it external so `down -v` can't delete data.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
