# Software Design Document: Leads pipeline + Claude MCP connector

Subtasks: [`tasks/`](./tasks). Amendments at the end override anything above them.

### Overview

Adds a Lead entity to the owner dashboard. Leads are researched Instagram businesses. A scheduled Claude session on claude.ai writes them through a custom remote MCP connector served by apps/api with three tools: upsert_lead, list_leads, list_services. The owner reviews leads at /dashboard/leads (a table with a status filter and an income sort, with lost leads hidden by default) and /dashboard/leads/[id] (every research section, sources, status, editable notes). From the detail page the owner can turn a lead into a client workspace in one click. That creates the client and its 4 template pages, fills the Analysis page from the lead, marks the lead won, links it to the client and redirects to that Analysis page. If the lead is already converted, the button reads "Open workspace".

### Architecture

- packages/contracts: a new `leads` domain (statuses, limits, error keys, zod schemas) and a new `services` domain (the owner's offered services, in English). The API reads `services` for list_services and the landing's English copy spreads it, so there is one source of truth. RESERVED_SLUGS gains "leads".
- apps/api:
  - New `app.lead` table (drizzle schema + migration).
  - New module `src/leads/`:
    - `utils.ts`: upsertLead, getLeadHandles, mergeSources, row mapper.
    - `analysis.ts`: a deterministic lead-to-BlockNote builder.
    - `leads.ts`: leadRouter with list, get, update, convert (all ownerProcedure).
  - clients/utils.ts gains `insertClientWithPages(tx, values)`, extracted from client.create so client.create and lead.convert share it.
  - New module `src/mcp/`: `mcp.ts` builds a stateless McpServer with the 3 tools on top of leads/utils. It is mounted at `API_PATHS.mcp` ("/mcp") in server.ts behind an OAuth bearer guard plus an owner check, with the small body limit and the per-IP rate limiter.
  - OAuth 2.1 authorization server: the `@better-auth/mcp` plugin (built on `@better-auth/oauth-provider`) plus `jwt()`, added to the existing Better Auth instance. It adds OAuth tables to the `auth` schema.
- apps/web:
  - The API has no public port. Caddy only reaches the web (docker-compose.yml), so the connector's public HTTPS URL is `https://<web>/api/mcp`, a `createApiProxy` route (widgets/mcp), plus root `/.well-known/oauth-*` proxy routes.
  - New pages: /login resumes an OAuth authorize flow, and /consent is owner-only.
  - Dashboard: /dashboard/leads (static segment, wins over [slug]) and /dashboard/leads/[id]. Both are client components over tRPC react-query, like the tasks and clients pages.
  - The convert flow is a `lead.convert` tRPC mutation. There is no server action, matching every other dashboard mutation.
- Page selection in a workspace is path-based (`getPagePath(slug, pageId)` means `/dashboard/<slug>/p/<pageId>`), so convert returns `{ slug, pageId }` and the UI does `router.push(getPagePath(...))`.

### Data Model

`app.lead_status` enum: new, contacted, replied, meeting, proposal, won, lost. The values are repeated in the schema file, not imported (drizzle-kit rule in apps/api/AGENTS.md).
`app.lead`:

- `...auditColumns` (id uuid, created_at, updated_at, deleted_at; from src/db/columns.ts, same as the auth tables).
- name text not null.
- instagram_handle text not null unique: normalized (trimmed, leading "@" removed, lowercase).
- sells, audience, audience_source, location: text null.
- how_we_help, business_problem, contact_approach, contact_timing, what_to_build: text null.
- income_min integer null, income_max integer null, income_currency text null (ISO 4217), income_reasoning text null. All 4 are set together or all null.
- sources jsonb `$type<{label:string;url:string}[]>` not null default [].
- status lead_status not null default 'new'.
- notes text not null default ''.
- client_id uuid null unique, references app.client(id) ON DELETE SET NULL.
  Migrations:
- 0007_create_lead_table.sql (slice 02).
- 0008_create_oauth_tables.sql (slice 13): Better Auth oauth-provider/mcp + jwt tables in the `auth` schema. The exact tables come from the plugin's schema at the installed version.
  Rename the drizzle-generated migration files to descriptive names and update their `_journal.json` tags, like the existing ones.
  ⚠️ main already has 0000–0006, and the unmerged tasks stack owns 0007/0008 (see Open decisions).

### Interface Contracts

Contracts (`@thera/contracts/leads`):

- LEAD_STATUSES and LEAD_ERRORS (idInvalid, nameInvalid, handleInvalid, textInvalid, incomeInvalid, sourcesInvalid, statusInvalid, notesInvalid, notFound, alreadyConverted).
- Limits: MAX_LEAD_NAME_LENGTH=100 (same as the client name cap, so a converted lead always fits), MAX_LEAD_TEXT_LENGTH=2000, MAX_INCOME_REASONING_LENGTH=280, MAX_SOURCES=20, MAX_SOURCE_LABEL_LENGTH=200, MAX_SOURCE_URL_LENGTH=2048, MAX_NOTES_LENGTH=10000.
- instagramHandleSchema: trim, strip leading @, lowercase, /^[a-z0-9._]{1,30}$/.
- leadIncomeSchema: {min,max: int >= 0, currency: /^[A-Z]{3}$/ after uppercase, reasoning}, refined so min <= max.
- leadSourceSchema: {label, url: http/https only}.
- upsertLeadInputSchema: {instagramHandle, name, plus every research field and income, all optional and nullable, sources?}.
- leadIdInputSchema.
- updateLeadInputSchema: {id, status?, notes?}.
- convertLeadInputSchema = createClientInputSchema.extend({ id }), so it carries name and contactEmail.
- convertLeadOutputSchema: {slug, pageId}.
- leadListItemSchema: {id, name, instagramHandle, sells, audience, income|null, status, clientId, createdAt}.
- leadSchema: every field, plus income|null, sources, status, notes, clientId, client:{slug}|null, createdAt, updatedAt.
  Contracts (`@thera/contracts/services`): SERVICE_KEYS ("sd","ai","ux","ps","dv"), SERVICES: {key,name,body}[] (English), ServiceKey, Service.
  Contracts (routes): API_PATHS.mcp = "/mcp", PROXY_PATHS.mcp = "/api/mcp".
  tRPC (all ownerProcedure):
- lead.list() returns LeadListItem[]. Excludes deleted rows, ordered by created_at desc. Filtering and sorting happen on the client.
- lead.get({id}) returns Lead. NOT_FOUND lead.notFound.
- lead.update({id,status?,notes?}) returns Lead. NOT_FOUND. Sending no fields returns the row unchanged, like task.update.
- lead.convert({id,name,contactEmail}) returns {slug,pageId}.
  - NOT_FOUND lead.notFound.
  - CONFLICT lead.alreadyConverted when client_id is set.
  - BAD_REQUEST clients.slugTaken on a slug race.
  - One transaction: lock the lead row FOR UPDATE, insertClientWithPages, replace the analysis page's content with buildAnalysisContent(lead), set the lead to status='won' and client_id.
    MCP (streamable HTTP, stateless, POST /api/mcp through the proxy; GET answers 405):
- upsert_lead(input = upsertLeadInputSchema) returns {id, instagramHandle, status, created:boolean}.
  - Insert with `onConflictDoNothing(instagram_handle)`.
  - When nothing is inserted: SELECT … FOR UPDATE, write the sent research fields (omitted fields keep their value, explicit null clears), set sources = mergeSources(old,new) (dedupe by url, existing first).
  - Never writes status, notes or client_id.
- list_leads() returns [{instagramHandle, status}].
- list_services() returns SERVICES.
- Errors: validation failures come back as tool errors (isError) with the contract keys. Auth failures: 401 with `WWW-Authenticate: Bearer resource_metadata=…`, 403 for a non-owner token.
  UI:
- /dashboard/leads: LeadList (loading/error/empty states like ClientList), status filter (default "Open" = everything but lost; "All"; each status), income header button that toggles asc/desc (nulls last), rows link to getLeadPath(id).
- /dashboard/leads/[id]: LeadDetail with sections, sources as `<a target="_blank" rel="noopener noreferrer">`, LeadStatusSelect, LeadNotes (useAutosave + SaveStatus), LeadWorkspaceAction (convert dialog, or "Open workspace" linking to getWorkspacePath(client.slug)).

### Integration Points

- New deps:
  - apps/api: `@modelcontextprotocol/server` (^2.6, MCP SDK v2, zod ^4.2 peer; catalog zod 4.6.6 is compatible), `@better-auth/mcp` 1.7.32 (pulls `@better-auth/oauth-provider` and jose). Add `@better-auth/mcp` to the pnpm catalog next to better-auth: 1.7.32 must match.
  - apps/web: `@better-auth/oauth-provider` 1.7.32 via catalog, only if its client plugin is needed for login/consent.
  - Not needed: `@modelcontextprotocol/hono` (`WebStandardStreamableHTTPServerTransport` takes a Fetch Request directly).
- Auth decision: OAuth via `@better-auth/mcp`, not a static bearer token.
  - claude.ai custom connectors can't send custom headers or a static API key. They support authless or OAuth servers (Dynamic Client Registration, or a client ID/secret entered in the connector's Advanced settings; redirect `https://claude.ai/api/mcp/auth_callback`).
  - A static token would only work as a secret in the URL, which ends up in proxy and access logs. Rejected.
  - Cost of OAuth: new auth tables and a migration, a consent page, and the login page resuming the authorize flow.
  - Installed better-auth 1.7.32 no longer ships an MCP/OIDC plugin in core (checked dist/plugins). `@better-auth/mcp` 1.7.32 is its replacement: RFC 9728 resource metadata and resource-bound tokens. DCR is off unless enabled.
- Reused as-is: createApiProxy (streams responses, forwards Authorization and WWW-Authenticate), rate limiter, isOwnerEmail, getAvailableSlug, TEMPLATE_PAGES, useAutosave/SaveStatus, Select/Badge/Dialog/Form/Button, dashboard _mocks/trpc.ts.
- Modified: clients/clients.ts (create uses the extracted helper), landing English services copy (spreads SERVICES), dashboard top bar (Leads link), error-message map.

### Security & Validation

- Every lead tRPC procedure is ownerProcedure.
- The MCP guard:
  - validates the bearer token through the plugin (signature, expiry, audience = the MCP resource URL)
  - loads the user and requires isOwnerEmail, otherwise 403
- The consent endpoint also refuses non-owner sessions, API side: a portal client signed in through OTP holds a Better Auth session and must not be able to grant tokens. /consent on the web also renders a refusal for non-owners.
- Every MCP input goes through the contract zod schemas. Source URLs are http/https only (they render as links in the dashboard and in the Analysis page; the block renderer also filters them with SAFE_LINK_PROTOCOLS). Text is length-capped and checked with isStorableText (no NUL or lone surrogates for Postgres).
- /mcp uses the 64 KB body limit and the per-IP tRPC-style rate limit.
- Tokens are never logged. The OAuth client secrets and tokens are stored the way the plugin stores them (hashed/encrypted per plugin defaults).
- Convert runs in one transaction with a row lock, so a double-click can't create two clients.
- Reserving the "leads" slug protects the new static route.

### System-Level Acceptance Criteria

- [ ] `pnpm -r check:types`, `pnpm -r check:lint`, `pnpm -r test` and `pnpm -r build` are green on every slice branch.
- [ ] Migrations apply on a fresh database (createTestDatabase) and create `app.lead` with a unique instagram_handle and a unique, nullable client_id FK with ON DELETE SET NULL.
- [ ] upsert_lead with "@Acme.Shop" and then "acme.shop" produces 1 row. The second call refreshes the research fields, merges sources without duplicate urls, and leaves status, notes and client_id untouched.
- [ ] list_leads returns the handle and status of every lead. list_services returns the same 5 services the English landing shows.
- [ ] POST /api/mcp without a token answers 401 with a WWW-Authenticate resource_metadata pointer. A token for a non-owner user answers 403. An owner token can list and call the 3 tools.
- [ ] GET /.well-known/oauth-protected-resource… and /.well-known/oauth-authorization-server… on the web origin return the metadata claude.ai needs.
- [ ] A client named "Leads" gets slug `leads-2`. updateClientInputSchema refuses slug "leads".
- [ ] /dashboard/leads lists leads (name, sells, audience, income range, status). Lost leads are hidden until the filter says so. The income column sorts asc/desc with nulls last. The nav shows "Leads".
- [ ] /dashboard/leads/[id] shows every section, sources as external links in a new tab, a status select that persists, and notes that autosave.
- [ ] "Create client workspace" shows a pending state, then lands on /dashboard/<slug>/p/<analysisPageId>. The Analysis page contains the lead's sections. The lead is won with client_id set. Reloading the lead shows "Open workspace". Converting twice answers alreadyConverted and creates nothing.
- [ ] A convert that fails mid-transaction leaves no client, no pages and an unchanged lead.

### Out of Scope

- Controlling or scheduling the Claude research run from the app.
- Deleting, archiving or soft-deleting leads in the UI (deleted_at exists per convention; lists filter it).
- Creating or editing leads by hand in the dashboard (MCP is the only writer of research fields).
- Spanish service copy for the API, and any change to the landing's visuals.
- Multi-currency conversion for the income sort.
- Moving the dashboard nav into the sidebar (that is the unmerged style/tasks stack's job).
- Refresh-token revocation UI and a list of connected OAuth clients.

### Testing Strategy

- Contracts: spec-level zod tests (handle normalization, income refinement, url protocol, reserved slug).
- API:
  - PGlite specs (createTestDatabase) for upsertLead/mergeSources and for leadRouter list/get/update/convert through createCallerFactory, including the rollback and double-convert cases.
  - A unit test for buildAnalysisContent (deterministic output, nulls skipped).
  - An MCP spec that drives the McpServer through WebStandardStreamableHTTPServerTransport with Fetch Requests (initialize, tools/list, tools/call) against PGlite.
  - A server.spec for the /mcp guard (401/403/200, with the token verifier stubbed) and the OAuth metadata routes.
- Web:
  - Vitest + RTL specs with the shared `_mocks/trpc.ts`: LeadList (states, default lost hidden, filter, sort), LeadDetail (sections, links, status change, notes autosave), ConvertLeadDialog (pending, redirect path, already-converted shows the link), the Textarea ui spec + snapshot + story, and the MCP proxy route-handler spec (forwards Authorization, streams).
  - Unit tests for get-visible-leads and format-income.
- Manual: MCP Inspector against a tunnel, then adding the connector in claude.ai (OAuth round trip, the 3 tools). Screenshots go in the UI PRs per CONTRIBUTION.md.

## Open decisions and risks

1. **Migration numbers collide with the tasks stack.** main ends at 0006, and the unmerged tasks stack adds `0007_create_task_comment_table` and `0008_add_urgent_task_priority`. Whichever stack merges second has to regenerate its migrations, because drizzle snapshots chain through `prevId`. My recommendation: merge the tasks stack first, or rebase the leads stack onto `feat/tasks-07-selectors-tags`.
2. **The nav entry will conflict.** On main the nav is `dashboard-top-bar.tsx`; the tasks and style stacks move it to `app-sidebar/dashboard-nav/constants.ts`. Slice 06 edits the top bar, so whoever merges later moves the Leads link over.
3. **A contact email is needed to convert.** The client table requires `contact_email` and leads have none, so the convert dialog asks for one. The alternative is making `contact_email` nullable, which changes the client schema, the portal access and the settings form. Your call.
4. **DCR vs a pre-registered client.** I chose DCR (most compatible with claude.ai), limited to claude.ai's callback if the plugin allows it, with owner checks at consent and at the resource. The safer option is a single pre-registered client whose ID and secret go into claude.ai's Advanced settings. That depends on the plugin supporting static clients; the slice 13 spike should confirm.
5. **Not verified:** what claude.ai currently supports (CIMD, MCP protocol version 2026-07-28 vs older). The plugin's README suggests `legacy: "reject"`; I advise against it until a real connector has worked.
6. **Income period and currency.** I assumed monthly revenue. Sorting mixed currencies compares only the numbers.
7. **Upsert semantics for omitted fields.** I chose "omitted keeps, null clears"; replacing everything each run would be simpler but risks wiping data on a partial run. The lead name is refreshed too.
8. **A deleted workspace re-enables convert.** The FK uses `ON DELETE SET NULL`, so the lead stays won and "Create client workspace" appears again.
9. **Reserving "leads"** makes an existing client with that slug unreachable. Check production data.
10. **Optional slice.** Slice 05 (Textarea) exists only because FOUNDATIONS prefers shared UI. If a native textarea is acceptable for the notes, drop it.

I didn't read DESIGN.md (the UI slices say to read it) or the Next docs for `.well-known` route folders. I also haven't confirmed `@better-auth/mcp`'s exact option names or well-known paths; I only read its npm README and metadata. The biggest risk is the OAuth plugin's real API, which is why it comes last and starts with a spike.

## Amendments (approved 2027-01-01)

1. main already contains the tasks stack (migrations 0007_create_task_comment_table, 0008_add_urgent_task_priority). Lead table migration = 0009, OAuth tables = 0010. No migration collision risk.
2. Nav lives in apps/web/app/dashboard/_components/app-sidebar/dashboard-nav/constants.ts on main (not dashboard-top-bar.tsx). Slice 06 adds the Leads entry there.
3. Convert dialog asks the owner for the client's contact email (client.contact_email stays required). convert input includes contactEmail.
4. Income gets a `period` field: enum LEAD_INCOME_PERIODS = ["one_time","weekly","monthly","yearly"]. Income object = {min, max, currency, period, reasoning}; 5 columns set together or all null (income_period pg enum or text+check, follow repo convention). Display: "1,000–5,000 USD / month" or "1,000–5,000 USD one-time". Sort still compares numbers only (max then min, nulls last) — documented shortcut.
5. Each slice branch is cut from the previous slice; slice 01 from freshly pulled main (done: feat/leads-01-contracts).
6. Security hardening, to land in Subtask 12 (MCP tools), where untrusted writes begin:
   a. cap merged sources at MAX_SOURCES inside mergeSources (apps/api/src/leads/utils.ts), keeping existing first.
   b. buildAnalysisContent (apps/api/src/leads/analysis.ts) skips any source whose URL protocol is not http:/https:.
   c. upsertLead on a soft-deleted handle: leave the row deleted (do not refresh it) and return it as status-unchanged with created:false plus a `deleted: true` flag, so list_leads/Claude treat it as suppressed. Add a spec.
7. Slice 15 MUST verify tokens with requireMcpAuth (iss, aud = resource, azp) AND check the token `sub` is the owner user; never rely on the JWT signature alone (signing keys are shared). Proxy /.well-known/oauth-protected-resource(/api/mcp) and /.well-known/oauth-authorization-server from the web origin to auth.handler. Slice 13 already disabled the jwt session header and restricts DCR fields (OAUTH_FORBIDDEN_REGISTER_FIELDS; token_endpoint_auth_method must be none).
8. Deferred (not in this stack): periodic cleanup of unused oauth_client rows created by open DCR.
