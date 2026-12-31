# Subtask 6 — Add the BlockNote editor, autosave and S3 uploads

Phase 2 · SDD: [Interface Contracts](../SDD.md#interface-contracts), [Integration Points](../SDD.md#integration-points)

#### Context

The Notion-like wiki: block editing, autosave, sharing toggle, markdown export and file uploads to S3.

#### What to implement

- `app/dashboard/[slug]/p/[pageId]/page.tsx`: BlockNote editor (`@blocknote/shadcn`, themed with `DESIGN.md` tokens), editable title, debounced (1 s) autosave via `page.update`, "Saved" indicator, "Shared" toggle (onboarding/contract/analysis only), "Export .md" via `blocksToMarkdownLossy`.
- API: `POST /upload` (owner only, mime allowlist, 100 MB) → S3 `uploads/<clientId>/<uuid>` + `file` row. `file.url` returns a presigned GET valid 5 min.
- Wire BlockNote `uploadFile` to `/api/upload`; resolve file links through `file.url`.
- Web proxy `app/api/upload/route.ts`.

#### Where

`apps/web/app/dashboard/[slug]/p/[pageId]/**`, `apps/web/app/api/upload/route.ts`, `apps/api/src/files/**`, `apps/api/src/db/schemas/file.ts`, `packages/contracts/src/files/**`.

#### Acceptance criteria

- [ ] Type → reload → same content.
- [ ] Slash commands, drag handles, headings, checklists and code blocks work.
- [ ] A PDF and an image upload to S3, open via presigned link, and the link expires after 5 minutes.
- [ ] A disallowed type (or a file whose contents contradict its type) returns 400; an oversized file returns 413.

#### Out of scope

Real-time collaboration, page history.

#### Depends on

Subtask 5 — Build the dashboard shell, client list and workspace sidebar

#### Technical notes

⚠️ Clarify (verify while building): BlockNote compatibility with React 19.2 / Next 16.3; fall back to Tiptap + a slash-command extension if it fails. Load the editor client-only with `dynamic(..., { ssr: false })`.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
