# @thera/api

Node.js backend service for Thera: a tRPC router served by Hono on Node ≥ 24, Postgres via Drizzle ORM. The web app imports only its `AppRouter` type (`@thera/api/trpc`); validation schemas both apps share live in [`@thera/contracts`](../../packages/contracts/AGENTS.md).

## Conventions

- Node runs the TypeScript sources directly: erasable TypeScript only (no `enum`, `namespace`, parameter properties) and relative imports with the `.ts` extension.
- One folder per module under `src/<module>/` with `<module>.ts` (exports `<module>Router`, registered in `src/trpc/root-router.ts`), `schemas.ts`, `types.ts`, `constants.ts`; files are kebab-case with no type segment; non-entry files use named exports.
- Read functions are `get*`; the Hono context parameter is `ctx`.
- Plain JSON over tRPC (no transformer), dot-style procedure paths (`/trpc/health.ping`). Errors carry i18n keys from `@thera/contracts`, never stack traces or SQL (see `src/trpc/trpc.ts`).
- Database access goes through Drizzle only; the connection is built once in `createApp()` and read as `ctx.get("db")`. One Postgres schema per domain under `src/db/schemas/`, re-exported from `src/db/schema.ts`. `auth` holds Better Auth's tables, `app` the dashboard's (`client`, `page`, ...). Schema files don't import `@thera/contracts` (drizzle-kit loads them without the `development` condition), so enum values are repeated there.
- Specs sit next to the file they cover and `vi.mock("../db/client.ts")` to skip the real connection.
- Specs of routers that query the database run against an in-memory Postgres (PGlite) with every `drizzle/` migration applied: `createTestDatabase()` in `src/db/test-database.ts` (see `src/clients/clients.spec.ts`). No Docker needed.
- Workspace packages load from source in dev, tests and type-checks (`development` condition); `pnpm build` uses their `dist/`.

## Scripts

| Script             | What it does                              |
| ------------------ | ----------------------------------------- |
| `pnpm dev`         | Run `src/main.ts` with `--watch`          |
| `pnpm build`       | Compile to `dist/`                        |
| `pnpm start`       | Run the compiled `dist/main.js`           |
| `pnpm test`        | Run Vitest once                           |
| `pnpm check:types` | Type-check (incl. specs) without emitting |
| `pnpm check:lint`  | ESLint                                    |
| `pnpm db:generate` | Generate SQL migrations from the schema   |
| `pnpm db:migrate`  | Apply pending migrations                  |
| `pnpm db:push`     | Push the schema directly (local dev only) |

`PORT` (default `3001`) sets the listening port; `DATABASE_URL` is required (see the root `.env.example`). `dev` and the `db:*` scripts load `apps/api/.env` if present.

## Auth

Owner-only: Google sign-in through Better Auth (`src/auth/`, served at `/api/auth/*`, proxied by the web), allowed only for `OWNER_EMAIL` (`databaseHooks.user.create.before`; compared lowercased, and the email must be verified). Procedures use `ownerProcedure` (`UNAUTHORIZED` without a session, `FORBIDDEN` for any other user); `publicProcedure` is only for what must work signed out. Request bodies are capped at 64 KB, except on `/trpc` for requests carrying a session cookie (page content is up to 1M characters): 4 MB (`MAX_TRPC_BODY_BYTES`, in `@thera/contracts/routes`, which the web proxy reads too). A tRPC batch holds at most 10 calls (`MAX_BATCH_SIZE`, same place; the web's batch links use it). Every tRPC request is rate limited per client IP by a Hono middleware ahead of the handler, so before the session lookup (`src/rate-limit/`). `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `OWNER_EMAIL`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are required in production (startup fails otherwise); in dev, missing ones stay unset (Better Auth's own defaults apply) and nobody can sign in. Route paths (`/trpc`, `/api/auth`, `/health`, `/upload`) and the web proxies' paths live in `@thera/contracts/routes`; build paths with its `joinPath`.

## Uploads

`POST /upload` (`API_PATHS.upload`, `src/files/upload.ts`, Hono, multipart: `file`, `clientId`, optional `pageId`) is owner only: it reads the session cookie itself (`getSessionUser`) and answers `401`/`403`. Its body is capped at `MAX_UPLOAD_BODY_BYTES` (`MAX_FILE_BYTES`, 100 MB, + multipart framing, from `@thera/contracts/files`; the web proxy and the editor use the same constants) and, like `/trpc`, only requests carrying a session cookie get that cap (others 64 KB). The cap is sized for videos; the handler holds the file in memory (the parsed form and the file, about 3 copies), so at most `MAX_CONCURRENT_UPLOADS` (3, `src/files/constants.ts`) run per process and more get `429` (`common.tooManyRequests`). The container's memory must hold roughly `MAX_CONCURRENT_UPLOADS` × 3 × `MAX_FILE_BYTES` (about 900 MB) on top of the rest of the API. The file's mime type must be in the allowlist (`ALLOWED_FILE_MIME_TYPES`: PDF; png, jpeg, webp, gif, avif, heic, heif, bmp, tiff, ico, svg; mp4, webm, mov, ogg, mkv, mpeg; woff/woff2/ttf/otf) and, for everything but SVG and fonts, its first bytes must match it (`400` otherwise, `matchesFileSignature`, which fails closed for a type it has no case for); a file over `MAX_FILE_BYTES` is `413`. Objects go to `uploads/<clientId>/<uuid><ext>` in S3 with `ContentType` and a `Content-Disposition` (`inline` for raster images and videos, whose signature is checked; PDFs, SVGs and fonts are `attachment`; see `INLINE_MIME_TYPES`) and a row in `app.file`. File names lose directories, control and bidi-control characters. `file.url` presigns a 5-minute GET (owner only; it must be scoped to a shared page's files before the client portal uses it).

S3 settings (`S3_BUCKET`, `S3_REGION`, `UPLOADS_AWS_ACCESS_KEY_ID`, `UPLOADS_AWS_SECRET_ACCESS_KEY`, optional `AWS_ENDPOINT_URL`, ignored in production) are read once in `createApp()` (`src/files/config.ts`): required in production (startup fails), otherwise uploads are disabled and both answer `503` `files.uploadsDisabled`. Specs swap the `Storage` (`src/files/types.ts`) for a fake.
