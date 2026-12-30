# Subtask 1 — Split the repo into a pnpm monorepo with `apps/web`

Phase 0 · SDD: [Architecture](../SDD.md#architecture)

#### Context

Phase 0. Every later subtask depends on this layout, and the landing page is live, so it ships with no behaviour change.

#### What to implement

- Move everything for the app (`app`, `components`, `hooks`, `providers`, `utils`, `widgets`, `public`, `stories`, all configs, `instrumentation*`, `sentry.*`, `DESIGN.md`, `FOUNDATIONS.md`) into `apps/web/`. Rename the package to `@thera/web`.
- Root: `pnpm-workspace.yaml` with `packages: [apps/*, packages/*]` and a `catalog` for shared versions; root `package.json` runs scripts with `pnpm -r`, like alfred.
- `next.config.ts`: add `outputFileTracingRoot: path.join(__dirname, "../..")`.
- `apps/web/Dockerfile` modelled on alfred's, keeping the current build args and the Sentry build secret. Point `docker-compose.yml` `web.build` at it, keeping the `live` network and the `thera-web` alias.
- Update paths in `AGENTS.md` and README.

#### Where

Repo root, `apps/web/**`, `docker-compose.yml`, `apps/web/Dockerfile`; delete the root `Dockerfile`.

#### Acceptance criteria

- [ ] `pnpm install && pnpm -r build` succeeds; `pnpm --filter @thera/web dev` serves `/` and `/es`.
- [ ] `docker compose build web && docker compose up web` serves the landing at `thera-web:3000`.
- [ ] Storybook, Vitest and Chromatic scripts run from `apps/web`.
- [ ] `~` alias imports still resolve.

#### Out of scope

The API, the database, any UI change.

#### Depends on

None

#### Technical notes

The standalone server moves to `apps/web/server.js` (see alfred's web Dockerfile comment). `.env` stays at the root for Compose. ⚠️ Clarify: how is buildwiththera deployed today? If it's a manual `git pull && docker compose up -d --build` on the VPS, document the new steps.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
