# Subtask 10 — Add the create/open client workspace action

Branch: `feat/leads-10-convert-action`. **10 files.**

#### Context

SDD Interface Contracts (`lead.convert`) and UI.

#### What to implement

- `LeadWorkspaceAction`: when `lead.client` is set, a Link "Open workspace" to `getWorkspacePath(slug)`; otherwise `ConvertLeadDialog`. Two ConditionalContainers.
- `ConvertLeadDialog`:
  - Form from `convertLeadInputSchema` (name defaults to the lead's name; contact email required);
  - submit calls `lead.convert`; the button is disabled and reads "Creating workspace…" while pending;
  - on success, invalidate `lead.get`, `lead.list` and `client.list`, call `requestHeadingFocus`, then `router.push(getPagePath(slug, pageId))`;
  - errors go to `form.setError("root")`.

#### Where

- A `apps/web/app/dashboard/leads/[id]/_components/convert-lead-dialog/convert-lead-dialog.tsx`
- A `apps/web/app/dashboard/leads/[id]/_components/convert-lead-dialog/types.ts`
- A `apps/web/app/dashboard/leads/[id]/_components/convert-lead-dialog/constants.ts`
- A `apps/web/app/dashboard/leads/[id]/_components/convert-lead-dialog/index.ts`
- A `apps/web/app/dashboard/leads/[id]/_components/convert-lead-dialog/convert-lead-dialog.spec.tsx`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-workspace-action/lead-workspace-action.tsx`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-workspace-action/types.ts`
- A `apps/web/app/dashboard/leads/[id]/_components/lead-workspace-action/index.ts`
- M `apps/web/app/dashboard/leads/[id]/_components/lead-detail/lead-detail.tsx`
- M `apps/web/app/dashboard/_mocks/trpc.ts` (leadConvert)

#### Acceptance criteria

- [ ] The pending state is visible while the mutation runs.
- [ ] On success, the router is pushed to `/dashboard/<slug>/p/<pageId>`.
- [ ] A converted lead shows "Open workspace" linking to `/dashboard/<slug>`.
- [ ] `leads.alreadyConverted` and `clients.slugTaken` show as a form error.

#### Out of scope

Changing the client's schema to make the contact email optional.

#### Depends on

Subtask 9 — Edit a lead's status and notes

#### Technical notes

- The mutation is in tRPC, not a server action, matching `new-client-dialog.tsx`.
- ⚠️ A contact email is required because `client.contact_email` is NOT NULL and leads only have Instagram (see Open decisions).

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
