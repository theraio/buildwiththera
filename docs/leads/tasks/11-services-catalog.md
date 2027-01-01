# Subtask 11 — Move the offered services into contracts

Branch: `feat/leads-11-services-catalog`. **6 files.**

#### Context

SDD Integration Points. `list_services` needs the services on the API. Today they exist only as landing copy (`components/landing/constants.ts`, in English and Spanish).

#### What to implement

- `@thera/contracts/services` exports `SERVICE_KEYS`, `SERVICES` (English key, name and body) and the `ServiceKey` and `Service` types.
- The landing's `ServiceKey` re-exports the contracts type.
- The English `services.items` become `SERVICES` plus each item's `hint`; the Spanish copy stays in the landing, keyed by the same `ServiceKey`.

#### Where

- M `packages/contracts/package.json`
- A `packages/contracts/src/services/constants.ts`
- A `packages/contracts/src/services/types.ts`
- A `packages/contracts/src/services/index.ts`
- M `apps/web/components/landing/types.ts`
- M `apps/web/components/landing/constants.ts`

#### Acceptance criteria

- [ ] The landing renders the same English and Spanish services as before; `landing.spec.tsx` is green.
- [ ] The rendered `llms.txt` and the SEO graph are unchanged.
- [ ] A key added in contracts is a type error in the Spanish copy until it is translated.

#### Out of scope

Changing service texts, and moving the Spanish copy.

#### Depends on

Subtask 10 — Add the create/open client workspace action

#### Technical notes

No new test: this moves data, and `landing.spec` plus the types cover it. Say so in the PR, as CONTRIBUTION.md asks.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
