# Subtask 2 — Create the lead table and the upsert logic

Branch: `feat/leads-02-lead-table`. **7 files.**

#### Context

SDD Data Model and the MCP upsert rule. The logic lives in `leads/utils.ts` so the MCP tools (subtask 12) call it directly.

#### What to implement

- The `leadStatus` enum and the `lead` table with `...auditColumns`, exported from `schema.ts`.
- `pnpm db:generate`, then rename the migration to `0007_create_lead_table.sql` and fix its journal tag.
- `mergeSources(existing, incoming)`: dedupe by exact url, existing sources first.
- `upsertLead(db, input)`:
  - insert with `onConflictDoNothing` on the handle;
  - when nothing was inserted, run a transaction: SELECT … FOR UPDATE, then update only the sent research fields plus the merged sources;
  - returns `{ id, instagramHandle, status, created }`.
- `getLeadHandles(db)`: `[{ instagramHandle, status }]` where `deleted_at` is null.

#### Where

- A `apps/api/src/db/schemas/lead.ts`
- M `apps/api/src/db/schema.ts`
- A `apps/api/drizzle/0007_create_lead_table.sql`
- A `apps/api/drizzle/meta/0007_snapshot.json`
- M `apps/api/drizzle/meta/_journal.json`
- A `apps/api/src/leads/utils.ts`
- A `apps/api/src/leads/utils.spec.ts`

#### Acceptance criteria

- [ ] First upsert creates the lead with status new and empty notes (`created: true`).
- [ ] A second upsert with a different case or "@" updates the same row (`created: false`). Sources are merged without duplicate urls. Status, notes and client_id set beforehand are unchanged.
- [ ] Omitted fields keep their value; an explicit null clears them.
- [ ] Migrations apply in PGlite.

#### Out of scope

tRPC, MCP.

#### Depends on

Subtask 1 — Add the leads contracts and reserve the leads slug

#### Technical notes

- Repeat the enum values in the schema file (don't import contracts).
- Store income as 4 columns and map them to and from the `income` object.
- client_id: `.unique()` and `references(() => client.id, { onDelete: "set null" })`.
- ⚠️ Migration number conflict with the tasks stack (see Open decisions).

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
