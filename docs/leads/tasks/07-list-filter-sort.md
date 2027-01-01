# Subtask 7 — Filter leads by status and sort them by income

Branch: `feat/leads-07-list-filter-sort`. **11 files.**

#### Context

SDD UI. The filter and sort run on the client over `lead.list`.

#### What to implement

- The filter is a `Select`: "Open" (default, everything but lost), "All", or one status.
- The income header is a button that cycles asc/desc and sets `aria-sort`. It sorts by income max, then min; nulls always last.
- `getVisibleLeads(leads, filter, sort)` is a pure function.

#### Where

- A `apps/web/app/dashboard/leads/_components/lead-status-filter/lead-status-filter.tsx`
- A `apps/web/app/dashboard/leads/_components/lead-status-filter/types.ts`
- A `apps/web/app/dashboard/leads/_components/lead-status-filter/index.ts`
- A `apps/web/app/dashboard/leads/_components/income-sort-header/income-sort-header.tsx`
- A `apps/web/app/dashboard/leads/_components/income-sort-header/types.ts`
- A `apps/web/app/dashboard/leads/_components/income-sort-header/index.ts`
- A `apps/web/app/dashboard/leads/_utils/get-visible-leads.ts`
- A `apps/web/app/dashboard/leads/_utils/get-visible-leads.test.ts`
- A `apps/web/app/dashboard/leads/_types/lead-list-view.ts`
- M `apps/web/app/dashboard/leads/_components/lead-list/lead-list.tsx`
- M `apps/web/app/dashboard/leads/_components/lead-list/lead-list.spec.tsx`
- (the filter options go in `_constants/lead-statuses.ts` if needed, making it 12)

#### Acceptance criteria

- [ ] By default lost is hidden; "All" shows it; picking "lost" shows only lost.
- [ ] Sorting asc and desc puts null incomes last in both directions.
- [ ] `aria-sort` reflects the state.

#### Out of scope

Server-side filtering or pagination, and persisting the filter in the URL.

#### Depends on

Subtask 6 — Add the leads list page and its nav entry

#### Technical notes

Leads in mixed currencies are sorted by number only (see Open decisions).

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
