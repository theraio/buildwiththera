# Subtask 3 — Add owner Google auth and protect `/dashboard`

Phase 1 · SDD: [Security & Validation](../SDD.md#security--validation)

#### Context

The owner-only half of auth: Google sign-in restricted to `OWNER_EMAIL`, and route protection.

#### What to implement

- better-auth in `apps/api/src/auth/`: Drizzle adapter, Google provider, `databaseHooks.user.create.before` rejecting any email ≠ `OWNER_EMAIL`.
- `ownerProcedure` in `trpc.ts`; `me` requires the owner.
- Web: `app/login/page.tsx` ("Continue with Google"); `app/dashboard/layout.tsx` fetches the session server-side and redirects to `/login` without an owner session.
- The API refuses to start in production with the default `BETTER_AUTH_SECRET`.

#### Where

`apps/api/src/auth/**`, `apps/api/src/trpc/trpc.ts`, `apps/api/src/db/schemas/auth.ts`, `apps/web/app/login/**`, `apps/web/app/dashboard/layout.tsx`.

#### Acceptance criteria

- [ ] The owner's Google account reaches `/dashboard`; another Google account gets an error and no user row is created.
- [ ] `/dashboard/*` redirects to `/login` without a session.
- [ ] An owner procedure called without the owner session returns `UNAUTHORIZED`/`FORBIDDEN`.

#### Out of scope

Client one-time codes.

#### Depends on

Subtask 2 — Scaffold `apps/api`, `packages/contracts`, Postgres and the web proxies

#### Technical notes

`BETTER_AUTH_URL` must be `https://buildwiththera.com` (Google's callback goes through the web proxy). Compare emails lowercased.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
