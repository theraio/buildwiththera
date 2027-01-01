# Subtask 12 — Build the MCP server and its three tools

Branch: `feat/leads-12-mcp-tools`. **5 files.**

#### Context

SDD Interface Contracts (MCP). The server is built here but not mounted, so no unauthenticated write path ever ships.

#### What to implement

- `createMcpServer(db)` returns a stateless `McpServer` (from `@modelcontextprotocol/server` v2) registering `upsert_lead` (input `upsertLeadInputSchema`), `list_leads` and `list_services`.
- Each tool returns JSON text plus `structuredContent`.
- Zod failures come back as `isError` with the contract keys.
- Tool descriptions tell Claude to call `list_leads` first and skip handles it already has, and to base "how we help" on `list_services`.

#### Where

- M `apps/api/package.json`
- M `pnpm-lock.yaml`
- A `apps/api/src/mcp/mcp.ts`
- A `apps/api/src/mcp/constants.ts` (server name and version, tool names, descriptions)
- A `apps/api/src/mcp/mcp.spec.ts`

#### Acceptance criteria

- [ ] Driven through `WebStandardStreamableHTTPServerTransport` with Fetch Requests against PGlite: initialize works; `tools/list` returns the 3 tools with JSON Schemas; `upsert_lead` creates and then refreshes; `list_leads` returns handle and status; `list_services` equals `SERVICES`.

#### Out of scope

Auth and the HTTP route.

#### Depends on

Subtask 11 — Move the offered services into contracts

#### Technical notes

- Check the JSON Schema generated for schemas with `.transform` (handle, currency); use the input-side schema if the SDK emits output types.
- Keep the SDK's default legacy-protocol handling (don't set `legacy: "reject"`) until claude.ai's protocol version is verified.
- The server uses relative `.ts` imports and erasable TypeScript only.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
