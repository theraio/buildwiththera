# Subtask 13 — Turn Better Auth into the MCP OAuth authorization server

Branch: `feat/leads-13-oauth-server`. **11 files.**

#### Context

SDD Integration Points and Security (the auth decision).

#### What to implement

- Add `@better-auth/mcp` 1.7.32 to the catalog and to the API.
- In `createAuth`, add `jwt()` plus `mcp({ loginPage: "/login", consentPage: "/consent", resource: <BETTER_AUTH_URL> + PROXY_PATHS.mcp, … })`.
- Enable DCR, with redirect URIs limited to claude.ai's callback if the plugin supports an allowlist.
- Add the plugin's tables to `db/schemas/auth.ts` and to the drizzle adapter schema map, then migration 0008.
- A `hooks.before` rule refuses the consent/authorize grant for non-owner sessions.
- Add `API_PATHS.mcp` and `PROXY_PATHS.mcp`.

#### Where

- M `pnpm-workspace.yaml`
- M `apps/api/package.json`
- M `pnpm-lock.yaml`
- M `apps/api/src/auth/utils/better-auth.ts`
- M `apps/api/src/auth/constants.ts`
- M `apps/api/src/db/schemas/auth.ts`
- A `apps/api/drizzle/0008_create_oauth_tables.sql`
- A `apps/api/drizzle/meta/0008_snapshot.json`
- M `apps/api/drizzle/meta/_journal.json`
- M `packages/contracts/src/routes/constants.ts`
- A `apps/api/src/auth/mcp-oauth.spec.ts`

#### Acceptance criteria

- [ ] The authorization-server and protected-resource metadata are served (through `auth.handler`) with the right issuer and resource.
- [ ] DCR registers a client.
- [ ] A portal (OTP) session can't grant consent.
- [ ] Existing auth specs stay green; Google and OTP sign-in are unchanged.

#### Out of scope

Web pages, and the /mcp route.

#### Depends on

Subtask 12 — Build the MCP server and its three tools

#### Technical notes

- Start with a short spike: read the installed `@better-auth/mcp` and `oauth-provider` types for the exact options (`allowDynamicClientRegistration`, the redirect allowlist, the well-known paths, the `requireMcpAuth` / session helper).
- The `session.create.before` policy (Google callback only for the owner) must still pass.
- Cookies stay `sameSite: lax`, which matters for the claude.ai redirect back.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
