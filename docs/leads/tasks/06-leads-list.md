# Subtask 6 — Add the leads list page and its nav entry

Branch: `feat/leads-06-leads-list`. **19 files.**

#### Context

SDD UI for `/dashboard/leads`.

#### What to implement

- `ROUTES.LEADS`, `getLeadPath(id)`, and a "Leads" link in the top bar next to "My tasks".
- `LEAD_ERRORS` messages in the error map.
- The page (h1 plus FocusOnArrival, like the tasks page).
- `LeadList` with loading, error and empty states, lost leads hidden, and a table of name, sells, audience, income range and status badge.
- Each row links to the detail page.
- Lead procedures added to `_mocks/trpc.ts`.

#### Where

- M `apps/web/app/_constants/routes.ts`
- M `apps/web/app/dashboard/_utils/paths.ts`
- M `apps/web/app/dashboard/_components/dashboard-top-bar/dashboard-top-bar.tsx`
- M `apps/web/utils/error-message/constants.ts`
- M `apps/web/app/dashboard/_mocks/trpc.ts`
- A `apps/web/app/dashboard/leads/page.tsx`
- A `apps/web/app/dashboard/leads/_components/lead-list/lead-list.tsx`
- A `apps/web/app/dashboard/leads/_components/lead-list/index.ts`
- A `apps/web/app/dashboard/leads/_components/lead-list/lead-list.spec.tsx`
- A `apps/web/app/dashboard/leads/_components/lead-row/lead-row.tsx`
- A `apps/web/app/dashboard/leads/_components/lead-row/types.ts`
- A `apps/web/app/dashboard/leads/_components/lead-row/index.ts`
- A `apps/web/app/dashboard/leads/_components/lead-status-badge/lead-status-badge.tsx`
- A `apps/web/app/dashboard/leads/_components/lead-status-badge/types.ts`
- A `apps/web/app/dashboard/leads/_components/lead-status-badge/index.ts`
- A `apps/web/app/dashboard/leads/_constants/lead-statuses.ts` (labels and badge variants)
- A `apps/web/app/dashboard/leads/_utils/format-income.ts`
- A `apps/web/app/dashboard/leads/_utils/format-income.test.ts`
- A `apps/web/app/dashboard/leads/_mocks/leads.ts`

#### Acceptance criteria

- [ ] The nav shows Leads and it routes to `/dashboard/leads`; it does not hit the `[slug]` workspace.
- [ ] Loading, error (translated key) and empty states render.
- [ ] Lost leads aren't listed; the other statuses are.
- [ ] Income shows as "1,000–5,000 USD" or "—" when null.

#### Out of scope

Filter and sort controls, the detail page.

#### Depends on

Subtask 5 — Add a Textarea to the design system

#### Technical notes

- Read DESIGN.md.
- Use ConditionalContainer, no inline JSX handlers, and a component per row (FOUNDATIONS).
- format-income uses `Intl.NumberFormat`.
- The `lead-status-badge` mirrors `client-status-badge`.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
