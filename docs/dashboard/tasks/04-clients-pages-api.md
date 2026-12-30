# Subtask 4 — Add the client and page schemas, routers and template seeding

Phase 2 · SDD: [Data Model](../SDD.md#data-model), [Interface Contracts](../SDD.md#interface-contracts)

#### Context

Core domain: clients (= workspaces) and their wiki page tree, including the 4 starting pages.

#### What to implement

- Drizzle schemas + migration for `client` and `page`.
- Zod schemas in `packages/contracts/src/clients` and `/pages`.
- `client` router: list, get, create, update, delete. `create` inserts the client and 4 template pages in one transaction, from `apps/api/src/clients/templates/*.json` (title heading only for now).
- `page` router: tree, get, create, update, move, setShared, delete (template-kind pages can't be deleted).

#### Where

`apps/api/src/db/schemas/{client,page}.ts`, `apps/api/src/clients/**`, `apps/api/src/pages/**`, `packages/contracts/src/{clients,pages}/**`, `apps/api/drizzle/`.

#### Acceptance criteria

- [ ] `client.create` creates 1 client and 4 pages with kinds onboarding, contract, analysis, branding.
- [ ] A duplicate slug returns `BAD_REQUEST`.
- [ ] Deleting a client deletes its pages.
- [ ] `page.move` reorders siblings with no gaps or duplicate positions.

#### Out of scope

UI and file uploads.

#### Depends on

Subtask 3 — Add owner Google auth and protect `/dashboard`

#### Technical notes

Generate the slug from the name; make it unique with a numeric suffix (`-2`, `-3`, …). Cap `content` at ~1 MB in the schema.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
