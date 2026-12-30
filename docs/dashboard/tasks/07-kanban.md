# Subtask 7 — Add the kanban board and the My tasks view

Phase 3 · SDD: [Data Model](../SDD.md#data-model), [Interface Contracts](../SDD.md#interface-contracts)

#### Context

Simple per-client task management plus one cross-client view for a solo owner.

#### What to implement

- `task` schema + migration, contracts, `task` router (`list` sorts by due date when no client is given).
- `app/dashboard/[slug]/tasks/page.tsx`: 5 fixed columns, drag and drop with `@dnd-kit` calling `task.move`. Card sheet: title, description (BlockNote), priority, due date (`DatePicker`), labels.
- `app/dashboard/tasks/page.tsx`: all clients' tasks grouped into overdue / today / this week / later, with the client name.

#### Where

`apps/api/src/tasks/**`, `apps/api/src/db/schemas/task.ts`, `packages/contracts/src/tasks/**`, `apps/web/app/dashboard/[slug]/tasks/**`, `apps/web/app/dashboard/tasks/**`.

#### Acceptance criteria

- [ ] Dragging a card across or within columns persists after reload.
- [ ] Cards can be moved with the keyboard (dnd-kit keyboard sensor).
- [ ] My tasks lists every not-done task across clients, sorted by due date.

#### Out of scope

Custom columns, subtasks, calendar views.

#### Depends on

Subtask 4 — Add the client and page schemas, routers and template seeding

#### Technical notes

Integer positions with gaps (steps of 1000); renumber the column when a gap runs out.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
