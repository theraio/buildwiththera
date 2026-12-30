# Subtask 5 — Build the dashboard shell, client list and workspace sidebar

Phase 2 · SDD: [Architecture](../SDD.md#architecture)

#### Context

The Vercel-style UI frame every other screen lives in, built on `DESIGN.md` and `components/ui`.

#### What to implement

- `app/dashboard/page.tsx`: client list (name, status badge, open task count, last activity) and a "New client" dialog using `Dialog`, `Button` and inputs from `components/ui`.
- `app/dashboard/[slug]/layout.tsx`: workspace shell with a left sidebar (page tree, Tasks, GitHub, Settings).
- `app/dashboard/[slug]/settings/page.tsx`: edit client details, delete client.

#### Where

`apps/web/app/dashboard/**` with `_components/` (`client-list/`, `new-client-dialog/`, `workspace-sidebar/`, `page-tree/`).

#### Acceptance criteria

- [ ] Creating a client from the dialog opens its workspace with the 4 pages in the sidebar.
- [ ] UI uses only `DESIGN.md` tokens and works in light and dark themes.
- [ ] Keyboard-accessible (focus rings, landmarks).

#### Out of scope

The editor and the kanban board.

#### Depends on

Subtask 4 — Add the client and page schemas, routers and template seeding

#### Technical notes

Reuse `Badge`, `Avatar`, `Button`, `Dialog`. Only add a new `components/ui` component when none exists, and then with a spec and a story.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
