# Subtask 15 — Serve the MCP endpoint behind OAuth, through the web origin

Branch: `feat/leads-15-mcp-endpoint`. **11 files.**

#### Context

SDD Architecture and Security. This is where the connector goes live.

#### What to implement

- API `server.ts`, on `POST API_PATHS.mcp`: the small body limit, then the rate limiter, then the guard (the plugin verifies the bearer token; load the user; `isOwnerEmail` or 403; 401 with `WWW-Authenticate` `resource_metadata`), then the handler: `createMcpServer(db)` plus a per-request stateless transport.
- `GET` answers 405.
- Web: `widgets/mcp` builds `createApiProxy` handlers for `/api/mcp` and for the root well-known metadata, which is forwarded to the API's auth routes.
- Document the "MCP connector" section in `apps/api/AGENTS.md` (URL, auth, tools, how to add it in claude.ai).

#### Where

- M `apps/api/src/server.ts`
- M `apps/api/src/mcp/mcp.ts` (the handler factory)
- M `apps/api/src/server.spec.ts`
- M `apps/api/AGENTS.md`
- A `apps/web/widgets/mcp/index.ts`
- A `apps/web/widgets/mcp/route-handler.ts`
- A `apps/web/widgets/mcp/route-handler.spec.ts`
- A `apps/web/app/api/mcp/route.ts`
- A `apps/web/app/.well-known/oauth-protected-resource/[[...path]]/route.ts`
- A `apps/web/app/.well-known/oauth-authorization-server/[[...path]]/route.ts`
- M `.env.example` (comment: connector URL = `BETTER_AUTH_URL` + `/api/mcp`; no new variables)

#### Acceptance criteria

- [ ] No token: 401 with `resource_metadata`.
- [ ] Non-owner token: 403.
- [ ] Owner token (verifier stubbed in the spec): `tools/list` returns 200 with 3 tools.
- [ ] Bodies over 64 KB: 413.
- [ ] The web proxy forwards `Authorization`, streams the response and passes `WWW-Authenticate` through.
- [ ] The well-known URLs on the web origin return the API's metadata.
- [ ] Manual: MCP Inspector, then a claude.ai custom connector, completes OAuth and calls all 3 tools.

#### Out of scope

Scheduling Claude.

#### Depends on

Subtask 14 — Resume OAuth sign-in and add the owner consent page

#### Technical notes

- Route files stay one-line delegates into the widget (FOUNDATIONS, third-party wrapping).
- Check in `node_modules/next/dist/docs` that `app/.well-known/...` and optional catch-all route handlers behave as expected in this Next version.
- The exact well-known path suffixes (RFC 8414 / RFC 9728 path insertion) come from the subtask 13 spike.
- Apply the MCP spec's Origin check only when the header is present.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
