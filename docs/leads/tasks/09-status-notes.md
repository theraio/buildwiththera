# Subtask 9 — Edit a lead's status and notes

Branch: `feat/leads-09-status-notes`. **10 files.**

#### Context

SDD UI: status change and editable notes.

#### What to implement

- `LeadStatusSelect` (Select over LEAD_STATUSES, calls `lead.update`, invalidates `lead.get` and `lead.list`, shows an error on failure).
- `LeadNotes` (Textarea plus `useAutosave({ save: notes => lead.update })` plus `SaveStatus`, capped at MAX_NOTES_LENGTH).

#### Where

- A `apps/web/app/dashboard/leads/[id]/_components/lead-status-select/lead-status-select.tsx`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-status-select/types.ts`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-status-select/index.ts`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-notes/lead-notes.tsx`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-notes/types.ts`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-notes/index.ts`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-notes/lead-notes.spec.tsx`
- M `apps/web/app/dashboard/leads/[id]/_components/lead-detail/lead-detail.tsx`
- M `apps/web/app/dashboard/leads/[id]/_components/lead-detail/lead-detail.spec.tsx` (status change)
- M `apps/web/app/dashboard/_mocks/trpc.ts` (leadUpdate)

#### Acceptance criteria

- [ ] Changing the status calls `lead.update({ id, status })` and the badge updates.
- [ ] Typing in notes saves after the debounce and shows "Saved"; a failure shows the retry state.

#### Out of scope

Rich-text notes.

#### Depends on

Subtask 8 — Add the read-only lead detail page

#### Technical notes

Follow how the task sheet and page editor use `useAutosave` (`app/dashboard/_hooks/use-autosave.ts`).

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
