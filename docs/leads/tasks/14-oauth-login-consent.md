# Subtask 14 — Resume OAuth sign-in and add the owner consent page

Branch: `feat/leads-14-oauth-login-consent`. **11 files.**

#### Context

SDD Architecture (web login and consent).

#### What to implement

- `/login`: when it carries the authorize query, don't redirect a signed-in owner to the dashboard; continue the authorize flow. Google's `callbackURL` returns to the authorize endpoint with the original, signed query.
- `/consent` is a server page:
  - no owner session: redirect to login;
  - otherwise a `ConsentCard` shows the client's name and the scopes, with Approve and Deny buttons calling the oauth-provider consent endpoint through `authClient`.
- Add the oauth-provider client plugin to `authClient` if the plugin requires it.

#### Where

- M `apps/web/package.json`
- M `pnpm-lock.yaml`
- M `apps/web/widgets/auth/client.ts`
- M `apps/web/app/login/page.tsx`
- M `apps/web/app/login/_components/login-card/login-card.tsx`
- M `apps/web/app/login/_components/login-card/login-card.spec.tsx`
- A `apps/web/app/consent/page.tsx`
- A `apps/web/app/consent/_components/consent-card/consent-card.tsx`
- A `apps/web/app/consent/_components/consent-card/types.ts`
- A `apps/web/app/consent/_components/consent-card/constants.ts`
- A `apps/web/app/consent/_components/consent-card/index.ts`
- A `apps/web/app/consent/_components/consent-card/consent-card.spec.tsx`
- (12 files if `pnpm-lock` changes twice; otherwise 11)

#### Acceptance criteria

- [ ] Without the OAuth query, login behaves exactly as before (existing spec).
- [ ] With it, sign-in sends Google a callbackURL back to the authorize continuation.
- [ ] Approve and Deny call consent with `accept: true` / `false`.
- [ ] A non-owner sees a refusal and never sees Approve.

#### Out of scope

A list of connected apps, and revoking access.

#### Depends on

Subtask 13 — Turn Better Auth into the MCP OAuth authorization server

#### Technical notes

Read DESIGN.md. Reuse the `LoginCard` layout and tokens. The consent page gets `robots: noindex`.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
