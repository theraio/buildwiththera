# Subtask 5 — Add a Textarea to the design system

Branch: `feat/leads-05-ui-textarea`. **8 files.**

#### Context

The notes field in subtask 9 needs one. FOUNDATIONS requires shared UI in `components/ui` with a spec, a snapshot and a story.

#### What to implement

A flat `Textarea`: forwards native props and is styled like `Input` against DESIGN.md tokens.

#### Where

- A `apps/web/components/ui/textarea/textarea.tsx`
- A `apps/web/components/ui/textarea/types.ts`
- A `apps/web/components/ui/textarea/constants.ts`
- A `apps/web/components/ui/textarea/textarea.spec.tsx`
- A `apps/web/components/ui/textarea/__snapshots__/textarea.spec.tsx.snap`
- A `apps/web/components/ui/textarea/textarea.stories.tsx`
- A `apps/web/components/ui/textarea/index.ts`
- M `apps/web/components/ui/index.ts`

#### Acceptance criteria

- [ ] It renders, matches the snapshot and forwards `aria-*`, `value` and `onChange`.
- [ ] The story renders in Storybook.

#### Out of scope

A Form binding (`Form.Textarea`).

#### Depends on

Subtask 4 — Convert a lead into a client workspace in one transaction (stack order only)

#### Technical notes

Read DESIGN.md. Copy Input's class recipe from `components/ui/input/constants.ts`.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
