# Subtask 8 — Add the read-only lead detail page

Branch: `feat/leads-08-lead-detail`. **11 files.**

#### Context

SDD UI for `/dashboard/leads/[id]`.

#### What to implement

- `page.tsx` reads `params.id` (`PageProps<"/dashboard/leads/[id]">`) and renders `<LeadDetail id>`.
- `LeadDetail` uses `trpc.lead.get`: header (name, @handle linking to instagram.com/<handle>, status badge), sections via `LeadSection` (title plus text, hidden when empty), income via format-income, and `LeadSources` (external links).
- NOT_FOUND shows a "Lead not found" state with a link back to the list.

#### Where

- A `apps/web/app/dashboard/leads/[id]/page.tsx`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-detail/lead-detail.tsx`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-detail/types.ts`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-detail/index.ts`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-detail/lead-detail.spec.tsx`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-section/lead-section.tsx`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-section/types.ts`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-section/index.ts`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-sources/lead-sources.tsx`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-sources/types.ts`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-sources/index.ts`

#### Acceptance criteria

- [ ] Every non-empty section renders with its heading.
- [ ] Sources render as `<a href target="_blank" rel="noopener noreferrer">` showing their labels.
- [ ] An unknown id shows the not-found state.

#### Out of scope

Editing, and the convert action.

#### Depends on

Subtask 7 — Filter leads by status and sort them by income

#### Technical notes

- Read DESIGN.md.
- Reuse `isNotFoundError` from `dashboard/_utils/is-not-found-error.ts`.
- Check `node_modules/next/dist/docs` for the `PageProps` and params signature.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
