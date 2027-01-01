<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/brand/thera-horizontal-white.svg" />
    <img src="apps/web/public/brand/thera-horizontal.svg" alt="thera" width="220" />
  </picture>
</p>

<p align="center">
  🌱 <strong>Plant the right idea. Harvest real growth.</strong><br />
  The site of Thera — Matías Santillan’s software studio for growing businesses.
</p>

## 👋 What this is

Thera is a one-person software studio: every project is designed and built by Matías, directly with the client. This repo is its website — a single bilingual landing page (English at `/`, Spanish at `/es`) that explains how he works and invites people to start a project.

## 🗺️ A walk through the page

- 🌅 **Hero** — the promise, a first-person intro and the availability line (“up to three projects at a time”).
- 🌾 **How I work** — four seasons, Sow → Tend → Grow → Harvest, each with something concrete: a written analysis in 24 hours, a proof of concept in up to 72, a release every week and 30 days of support.
- 🛠️ **What I do** — five services as big rows. Hover one and it fills with light; click it and the project form opens with that service already picked.
- 🤝 **Directly with me** — who’s behind the work: portrait, a short bio and three commitments.
- 💬 **Good to know** — the questions people ask before writing, one answer open at a time.
- 🌳 **Let’s plant something** — the closing invitation.
- ✉️ **Project form** — a full-screen, three-step conversation (what, budget, details) that sweeps in over the page and lands in Matías’s inbox.

## ✨ Little things worth noticing

- 🌿 **Growing roots** — a three.js root system lives behind the whole page and grows as you scroll, crowding in around the close. See `apps/web/components/widgets/growth-scene`.
- 🎇 **Cursor sparks** — lime sparks trail the mouse everywhere, leaving a faint ember when you stop. See `apps/web/components/widgets/cursor-sparks`.
- 🫧 **Glass header** — a floating pill that tucks itself away while you read and comes back when you scroll up.
- 🎨 **Brand** — ink background, Chillax type and lime for every action. Tokens live in [`DESIGN.md`](./apps/web/DESIGN.md) and `apps/web/app/globals.css`.

Every animation respects reduced motion, and the page still reads well without WebGL or JavaScript. 💚

## 🧰 Built with

Next.js 16 · React 19 · TypeScript · Tailwind CSS v4 · GSAP · three.js · Radix UI · Zod · Vitest · Storybook · pnpm

The starter also wires in tRPC, Sentry and PostHog — they stay quiet until their environment variables are set.

## 🚀 Getting started

```bash
pnpm install
cp .env.example apps/web/.env.local   # fill in what you need
pnpm dev:web                          # then open http://localhost:3000
```

### 🔑 Environment variables

Everything is optional while working locally — [`.env.example`](./.env.example) lists them all.

- 📬 `RESEND_API_KEY`, `CONTACT_EMAIL_TO`, `CONTACT_EMAIL_FROM` — send project inquiries through [Resend](https://resend.com). The sender must use a domain verified in Resend; without these, the form shows a friendly error instead of sending.
- 🐞 `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_*` — error tracking.
- 📊 `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` — analytics.
- 🌐 `NEXT_PUBLIC_APP_URL` — the site’s public address.
- 🗄️ `DATABASE_URL`, `API_URL` — for running the API on your machine (`pnpm dev:api`, against `docker compose up -d db`). Inside Compose both are set by `docker-compose.yml`.
- 🐘 `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` — the Postgres container's credentials. `POSTGRES_PASSWORD` is required by Compose (no default); `POSTGRES_USER` and `POSTGRES_DB` default to `postgres` and `thera`.
- 🖼️ `CHROMATIC_PROJECT_TOKEN` — visual reviews of Storybook.

### 🧪 Handy scripts

Run these from the repo root; they fan out to every workspace package (`pnpm -r`).

- `pnpm dev` (or `pnpm dev:web`, `pnpm dev:api`) — run it locally (the API listens on `3001`)
- `pnpm db:migrate` — apply the API's database migrations
- `pnpm build` — build for production (`pnpm --filter @thera/web start` serves it)
- `pnpm test` — the test suite
- `pnpm check:types`, `pnpm check:lint`, `pnpm check:format` — keep things tidy (`fix:lint` and `format` fix them for you)

Storybook, Chromatic and watch-mode tests live in the web app: `pnpm --filter @thera/web storybook` (port 6006), `... chromatic`, `... test:watch`.

### 🐳 Running the whole stack locally

```bash
cp .env.example .env   # POSTGRES_PASSWORD is the only value you need
pnpm docker:dev        # db → migrate → api → web at http://localhost:3000 (API on :3001)
```

`docker-compose.dev.yml` layers on top of the production file: no alfred `live` network, ports published on localhost, the API in development mode (Google/SMTP/S3/GitHub are optional and turn off when unset), client sign-in codes printed to `docker compose logs api`, and a throwaway `db-dev-data` volume. `pnpm docker:dev:down` stops it; `pnpm docker:dev:reset` also wipes that local database. Production never loads this file.

### 🐳 Deploying with Docker

```bash
cp .env.example .env   # fill in the production values
pnpm docker:volume     # once: the database lives in the external thera_db-data volume, so `down -v` can't delete it
pnpm docker:up         # docker compose up -d --build: db → migrate → api (healthy) → web; alfred's Caddy serves it at https://buildwiththera.com
```

`pnpm docker:logs` follows the API and web logs; `pnpm docker:down` stops the stack.

The Dockerfiles live at `apps/web/Dockerfile` and `apps/api/Dockerfile`; the build context is the repo root (Compose handles it). `NEXT_PUBLIC_*` values are baked in at build time, so rebuild after changing them. The rest (`RESEND_*`, `CONTACT_EMAIL_*`) are read from `.env` when the container starts; the web gets only the variables listed under its `environment` in `docker-compose.yml`, never the database credentials. The web container publishes no port: it joins alfred's `live` Docker network as `thera-web`, and alfred's Caddy proxies `buildwiththera.com` to it (`deploy/Caddyfile` in the alfred repo). The API (`thera-api:3001`) and Postgres are not on `live`: the web reaches the API over the project's default network, and the database only publishes `127.0.0.1:5432` on the host (for local tools).

#### Deploy

On the VPS: `git pull && docker compose up -d --build`. The full guide (every env var, first-time setup, restore procedure) is in [`docs/DEPLOY.md`](./docs/DEPLOY.md).

#### Backups

The `backup` service dumps the database to `s3://$S3_BUCKET/backups/thera-<UTC timestamp>.sql.gz` once at start and then every `BACKUP_INTERVAL_SECONDS` (default 24h). With `S3_BUCKET` unset it logs that backups are disabled and exits, so local `docker compose up` needs no S3. The bucket needs versioning on and a lifecycle rule expiring `backups/` after 30 days; setup and restore steps are in [`docs/DEPLOY.md`](./docs/DEPLOY.md).

## 📁 Where things live

This is a pnpm workspace: the site is `apps/web` (`@thera/web`), the backend is `apps/api` (`@thera/api`: Hono + tRPC + Postgres via Drizzle) and the schemas they share are `packages/contracts` (`@thera/contracts`). Compose, `.env` and the docs stay at the root.

- `apps/web/app/` — routes (`/` and `/es`), the layout, global styles and fonts
- `apps/web/components/landing/` — the landing page, one folder per section; the project form and its Resend action are in `closing/contact-form/`
- `apps/web/components/widgets/` — the growing roots and the cursor sparks
- `apps/web/components/ui/` — design-system pieces like Button, Dialog and Input
- `apps/web/utils/` and `apps/web/widgets/` — shared helpers, plus the tRPC, auth, telemetry and analytics wiring (`/api/trpc`, `/api/auth` and `/api/health` forward to the API)
- `apps/api/src/` — one folder per module (`health/`, `me/`), the tRPC plumbing in `trpc/`, the database in `db/`
- `apps/web/public/` — brand assets, icons and the portrait

✍️ Want to change the words? All copy, in both languages, lives in `apps/web/components/landing/constants.ts`.

## 📚 More docs

- [`FOUNDATIONS.md`](./apps/web/FOUNDATIONS.md) — how code is named and organized
- [`CONTRIBUTION.md`](./CONTRIBUTION.md) — branches, commits and pull requests
- [`DESIGN.md`](./apps/web/DESIGN.md) — colors, type and spacing
- [`PRODUCT.md`](./PRODUCT.md) — who the site is for
- [`docs/`](./docs) — using tRPC and testing Sentry and PostHog
- [`MCP_SETUP.md`](./MCP_SETUP.md) — the MCP servers used while developing

<p align="center">Made with care in a one-person studio 🌱</p>
