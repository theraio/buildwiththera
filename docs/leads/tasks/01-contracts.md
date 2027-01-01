# Subtask 1 — Add the leads contracts and reserve the leads slug

Branch: `feat/leads-01-contracts`, based on main. **8 files.**

#### Context

SDD Interface Contracts. Every later slice imports these schemas. RESERVED_SLUGS has to include "leads" before the static `/dashboard/leads` route exists.

#### What to implement

- `@thera/contracts/leads`: the constants, schemas and types listed in the SDD (upsert, list item, lead, id, update, convert input/output, income, source, handle).
- `RESERVED_SLUGS` becomes `["tasks", "new", "leads"]`.
- A new `./leads` entry in `exports`.

#### Where

- M `packages/contracts/package.json`
- A `packages/contracts/src/leads/constants.ts`
- A `packages/contracts/src/leads/schemas.ts`
- A `packages/contracts/src/leads/types.ts`
- A `packages/contracts/src/leads/index.ts`
- A `packages/contracts/src/leads/schemas.spec.ts`
- M `packages/contracts/src/clients/constants.ts`
- M `packages/contracts/src/clients/schemas.spec.ts`

#### Acceptance criteria

- [ ] "@Acme.Shop " parses to "acme.shop". "acme shop" and 31-character handles are refused with `leads.handleInvalid`.
- [ ] Income with min > max, or a currency that isn't 3 letters, is refused. "usd" becomes "USD".
- [ ] Source URLs `javascript:…` and `ftp:…` are refused; http and https are accepted.
- [ ] convertLeadInputSchema reuses the client's name and contactEmail rules (lowercased email).
- [ ] Slug "leads" is refused by update and get; "leads-2" is accepted.

#### Out of scope

DB, API, UI.

#### Depends on

None

#### Technical notes

- Use `isStorableText` from `../pages/schemas.ts` on every string, as tasks do.
- URL check: `z.url({ protocol: /^https?$/ })`.
- Error messages are i18n keys only.
- ⚠️ If a client with slug "leads" already exists in production, it becomes unreachable at `/dashboard/leads`. Check before merging.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
