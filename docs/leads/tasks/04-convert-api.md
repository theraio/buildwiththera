# Subtask 4 — Convert a lead into a client workspace in one transaction

Branch: `feat/leads-04-convert-api`. **7 files.**

#### Context

SDD Architecture and Interface Contracts (`lead.convert`). It reuses the client creation logic.

#### What to implement

- Extract `insertClientWithPages(tx, { name, contactEmail, slug })` from `client.create` into `clients/utils.ts`; `client.create` calls it.
- `buildAnalysisContent(lead)` returns BlockNote blocks in the format of `templates/analysis.json`:
  - an h1 "Analysis";
  - h2 sections, in order: Business (sells, audience, audience source, location), How we can help, What it solves, First contact (approach, timing), What to build, Income estimate ("min–max CUR", then the reasoning);
  - Sources as `bulletListItem`s holding an inline `{ type: "link", href, content: [text] }`;
  - empty fields are skipped.
- `lead.convert`:
  1. `getAvailableSlug` before the transaction.
  2. In the transaction: lock the lead FOR UPDATE; if client_id is set, CONFLICT `leads.alreadyConverted`; `insertClientWithPages`; update the client's analysis page content; set the lead's status to won and client_id.
  3. Return `{ slug, pageId }`.

#### Where

- M `apps/api/src/clients/utils.ts`
- M `apps/api/src/clients/clients.ts`
- A `apps/api/src/leads/analysis.ts`
- A `apps/api/src/leads/analysis.test.ts`
- M `apps/api/src/leads/leads.ts`
- M `apps/api/src/leads/leads.spec.ts`
- M `apps/api/src/leads/constants.ts` (section headings)

#### Acceptance criteria

- [ ] Convert creates 1 client with 4 template pages. The analysis page content equals `buildAnalysisContent(lead)`. The lead is won with client_id set. The returned pageId is the analysis page.
- [ ] A second convert is CONFLICT, and the client count is unchanged.
- [ ] A forced failure after the client insert (e.g. a stubbed page update) leaves no client and an unchanged lead.
- [ ] Existing `clients.spec.ts` stays green.
- [ ] `buildAnalysisContent` is deterministic; null fields produce no empty headings.

#### Out of scope

UI.

#### Depends on

Subtask 3 — Expose lead list, get and update over tRPC

#### Technical notes

- Keep the `isUniqueViolation` → slugTaken mapping.
- Use `ctx.db.transaction` as client.create does.
- The content must stay within `MAX_CONTENT_LENGTH`; the field caps guarantee this.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
