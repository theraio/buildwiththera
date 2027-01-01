# Subtask 3 — Expose lead list, get and update over tRPC

Branch: `feat/leads-03-lead-router`. **5 files.**

#### Context

SDD Interface Contracts (tRPC). These are the web's data source.

#### What to implement

- `leadRouter` with `list`, `get` (left join client for `{ slug }`) and `update` (status and notes).
- Registered as `lead` in the root router.

#### Where

- A `apps/api/src/leads/leads.ts`
- A `apps/api/src/leads/constants.ts` (select column maps)
- A `apps/api/src/leads/leads.spec.ts`
- M `apps/api/src/leads/utils.ts` (row mapper)
- M `apps/api/src/trpc/root-router.ts`

#### Acceptance criteria

- [ ] Non-owner calls get UNAUTHORIZED or FORBIDDEN.
- [ ] `list` omits deleted rows, is newest first, and income is an object or null.
- [ ] `get` on an unknown id is NOT_FOUND `leads.notFound`.
- [ ] `update` changes only the sent fields; an empty patch returns the row.

#### Out of scope

convert.

#### Depends on

Subtask 2 — Create the lead table and the upsert logic

#### Technical notes

Mirror `task.update`'s empty-patch handling and `clients.spec.ts`'s caller setup.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
