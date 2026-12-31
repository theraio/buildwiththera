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
- 🖼️ `CHROMATIC_PROJECT_TOKEN` — visual reviews of Storybook.

### 🧪 Handy scripts

Run these from the repo root; they fan out to every workspace package (`pnpm -r`).

- `pnpm dev` (or `pnpm dev:web`) — run it locally
- `pnpm build` — build for production (`pnpm --filter @thera/web start` serves it)
- `pnpm test` — the test suite
- `pnpm check:types`, `pnpm check:lint`, `pnpm check:format` — keep things tidy (`fix:lint` and `format` fix them for you)

Storybook, Chromatic and watch-mode tests live in the web app: `pnpm --filter @thera/web storybook` (port 6006), `... chromatic`, `... test:watch`.

### 🐳 Deploying with Docker

```bash
cp .env.example .env         # fill in the production values
docker compose up -d --build # alfred's Caddy on the same VPS serves it at https://buildwiththera.com
```

The Dockerfile lives at `apps/web/Dockerfile`; the build context is the repo root (Compose handles it). `NEXT_PUBLIC_*` values are baked in at build time, so rebuild after changing them. The rest (`RESEND_*`, `CONTACT_EMAIL_*`) are read from `.env` when the container starts. The container publishes no port: it joins alfred's `live` Docker network as `thera-web`, and alfred's Caddy proxies `buildwiththera.com` to it (`deploy/Caddyfile` in the alfred repo).

#### Deploy

On the VPS: `git pull && docker compose up -d --build web`. The flow is unchanged; only the Dockerfile moved to `apps/web/Dockerfile`, and `.env` stays at the repo root.

## 📁 Where things live

This is a pnpm workspace: the site is `apps/web` (`@thera/web`). Compose, `.env` and the docs stay at the root.

- `apps/web/app/` — routes (`/` and `/es`), the layout, global styles and fonts
- `apps/web/components/landing/` — the landing page, one folder per section; the project form and its Resend action are in `closing/contact-form/`
- `apps/web/components/widgets/` — the growing roots and the cursor sparks
- `apps/web/components/ui/` — design-system pieces like Button, Dialog and Input
- `apps/web/utils/` and `apps/web/widgets/` — shared helpers, plus the tRPC, telemetry and analytics wiring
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
