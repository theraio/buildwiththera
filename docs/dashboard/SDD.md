# Software Design Document: Thera Dashboard v1

Subtasks: [`tasks/`](./tasks).

### Overview

An internal dashboard at `buildwiththera.com/dashboard` where the owner manages Thera clients. Each
client is a workspace with a BlockNote wiki (seeded with Onboarding, Contract, Analysis and
Branding), a simple kanban board, and read-only GitHub statistics. Clients get read-only access via
an email one-time code at `/c/<slug>`, only to Onboarding, Contract and Analysis pages the owner
marked as shared. The landing page stays unchanged.

### Architecture

- The repo becomes a pnpm monorepo, following alfred:
  - `apps/web`: the current Next 16 app (keeps `components/ui`, `DESIGN.md`, the `~` alias).
  - `apps/api`: Hono + tRPC + better-auth + Drizzle + `postgres`; exports the `AppRouter` type.
  - `packages/contracts`: zod schemas and error keys shared by API and web.
- The browser only talks to the web app. Like alfred, the web app forwards
  `app/api/trpc/[...trpc]`, `app/api/auth/[...all]` and `app/api/upload` to `API_URL`
  (`http://thera-api:3001`) over the internal Docker network.
- The local tRPC server in `widgets/trpc/server` (only `health` and `me`) moves into `apps/api`.
  `widgets/trpc/client` stays and is retyped against `@thera/api/trpc`.
- Compose: `web` (already on alfred's `live` network as `thera-web`) gets new `api`, `migrate`,
  `db` (Postgres 18) and `backup` containers. Only `web` is on `live`; alfred's Caddyfile is unchanged.
- Dashboard routes live under `apps/web/app/dashboard/` and `apps/web/app/c/[slug]/`, with
  route-local `_components` per `FOUNDATIONS.md`. Pages are guarded by a session check in a server
  layout, not middleware.

### Data Model

All new tables, in `apps/api/src/db/schemas/`, created with Drizzle migrations.

- `client`: id (uuid), name, slug (unique), contact_email, status enum (`lead|active|paused|done`), created_at, updated_at
- `page`: id, client_id (FK, cascade), parent_id (self FK, nullable, cascade), kind enum
  (`onboarding|contract|analysis|branding|custom`), title, icon (nullable), content (jsonb, BlockNote
  blocks), position (int), shared (bool, default false), updated_at
- `task`: id, client_id (FK, cascade), title, description (jsonb, nullable), status enum
  (`backlog|todo|in_progress|review|done`), priority enum (`low|medium|high`), due_date (date,
  nullable), labels (text[]), position (int), created_at
- `client_access`: id, client_id (FK, cascade), email (lowercased, unique per client), created_at
- `file`: id, client_id (FK, cascade), page_id (FK, set null), storage_key (unique), name, mime, size, created_at
- `github_repo`: id, client_id (FK, cascade), owner, name, installation_id (unique per client + repo)
- better-auth tables: user, session, account, verification

Migrations are additive only. Following alfred's rule, nothing is dropped or renamed in the same
deploy that stops using it.

### Interface Contracts

tRPC procedures are owner-only unless marked client.

- `client.list` (with open task count and last activity), `client.get({slug})`,
  `client.create({name, contactEmail})` (creates the client + 4 template pages in one
  transaction), `client.update`, `client.delete`.
- `page.tree({clientId})`, `page.get({id})`, `page.create({clientId, parentId?, title})`,
  `page.update({id, title?, icon?, content?})`, `page.move({id, parentId, position})`,
  `page.setShared({id, shared})`, `page.delete({id})` (template-kind pages can't be deleted).
- `task.list({clientId?})` (without a client: all clients, sorted by due date), `task.create`,
  `task.update`, `task.move({id, status, position})`, `task.delete`.
- `access.list({clientId})`, `access.add({clientId, email})`, `access.remove({id})` (also deletes
  that email's sessions).
- `POST /upload` (Hono, multipart, 100 MB limit (`MAX_FILE_BYTES`, shared through contracts)); `file.url({id})` returns a presigned GET valid 5 min.
- `github.installationRepos()`, `github.link({clientId, owner, name})`, `github.unlink({id})`, `github.stats({clientId})`.
- Client: `portal.pages({slug})`, `portal.page({slug, id})` — only `shared = true` pages of kind
  onboarding, contract or analysis.
- better-auth routes: Google sign-in, `/email-otp/send-verification-otp`, `/sign-in/email-otp`.
- Errors: `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `BAD_REQUEST`, with alfred's error keys as messages.

### Integration Points

- Google OAuth via better-auth.
- Resend SMTP (`smtp.resend.com:465`) via nodemailer in the API's email module (modelled on alfred's `email.ts`).
- AWS S3: `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`.
- GitHub App: `@octokit/app`, read-only metadata, contents, pull requests, issues.
- BlockNote (`@blocknote/core`, `@blocknote/react`, `@blocknote/shadcn`); `@dnd-kit/core`, `@dnd-kit/sortable`.
- Existing: `widgets/trpc/client`, `components/ui`, Sentry, PostHog.

**New env vars:** `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET`, `OWNER_EMAIL`, `SMTP_URL` (Resend: `smtps://resend:<RESEND_API_KEY>@smtp.resend.com:465`),
`EMAIL_FROM`, `S3_BUCKET`, `S3_REGION`, `BACKUP_AWS_ACCESS_KEY_ID`, `BACKUP_AWS_SECRET_ACCESS_KEY`
(backup service only), `UPLOADS_AWS_ACCESS_KEY_ID`, `UPLOADS_AWS_SECRET_ACCESS_KEY` (API only),
`BACKUP_INTERVAL_SECONDS`, `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`, `API_URL`.

**Owner setup pending:** S3 bucket name and region, plus two IAM users, each scoped to one prefix:
backup (`BACKUP_AWS_*`, `PutObject` on `backups/*`) and uploads (`UPLOADS_AWS_*`,
`PutObject`/`GetObject` on `uploads/*`).

### Security & Validation

- Every procedure input is validated with zod schemas from `packages/contracts`.
- Google sign-in is rejected in `databaseHooks.user.create.before` when the email ≠ `OWNER_EMAIL`.
- One-time codes are only sent to emails with a `client_access` row; 6 digits, 10 min expiry,
  3 attempts, rate-limited per IP and per email. The response is identical either way.
- `ownerProcedure`: session email = `OWNER_EMAIL`. `clientProcedure`: session email has a
  `client_access` row for the slug's client; read-only.
- S3 bucket is private; the API checks ownership before presigning. Upload mime allowlist: PDF,
  images, SVG, fonts.
- The API refuses to start in production with the default `BETTER_AUTH_SECRET` (alfred's pattern).
- Secrets only come from the VPS `.env`.

### System-Level Acceptance Criteria

- [ ] `buildwiththera.com` renders the same as before phase 0 (both locales, OG image, sitemap, robots).
- [ ] Google sign-in as `OWNER_EMAIL` reaches `/dashboard`; any other Google account is rejected.
- [ ] Creating a client creates exactly 4 pages: onboarding, contract, analysis, branding.
- [ ] Wiki edits autosave and survive a reload.
- [ ] A kanban card moved to another column stays there after a reload.
- [ ] A listed client email receives a code and sees only that client's shared Onboarding,
      Contract and Analysis pages; Branding, custom pages, tasks and GitHub return `FORBIDDEN`/`NOT_FOUND`.
- [ ] An unlisted email receives no code.
- [ ] An uploaded file lands in S3 and its presigned link stops working after 5 minutes.
- [ ] A linked repo shows commits/week, PRs opened vs merged, median time to merge, open vs closed issues.
- [ ] A daily DB backup appears in S3 under `backups/`.
- [ ] `pnpm -r check:lint check:types test build` passes.

### Out of Scope

Teammates or roles; contract signing; task ↔ GitHub sync; repo provisioning; custom kanban columns,
subtasks, sprints or calendar views; content of the 4 starting pages (title heading only); real-time
collaboration; search across pages; a mobile-optimised editor.

### Testing Strategy

- **Unit (Vitest):** owner/client authorization middleware, the Google email hook, the OTP send
  guard, GitHub stats math (median time to merge, weekly buckets), task/page reordering.
- **Integration (Vitest + test Postgres, like alfred's `root-router.spec.ts`):** each router via
  `createCallerFactory`; `client.create` seeding; portal only returns shared pages.
- **Component:** spec + story for any new `components/ui` component (per `FOUNDATIONS.md`).
- **E2E smoke (Playwright, manual):** owner login → create client → edit page → move card → client OTP flow.
