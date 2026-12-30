# Subtask 8 — Add client access with email one-time codes and the read-only portal

Phase 4 · SDD: [Security & Validation](../SDD.md#security--validation), [Interface Contracts](../SDD.md#interface-contracts)

#### Context

Clients read the Onboarding, Contract and Analysis pages the owner shares, via an email code.

#### What to implement

- `client_access` schema + `access` router; removing an email deletes that email's sessions.
- better-auth `emailOTP` plugin: `sendVerificationOTP` checks for a `client_access` row before sending through the email module (nodemailer + Resend SMTP). 6 digits, 10 min, 3 attempts, rate-limited per IP and per email.
- `clientProcedure` + `portal` router.
- Web: "Client access" section in settings (add/remove emails, copy `/c/<slug>` link). `app/c/[slug]/page.tsx`: email → code → read-only list of shared pages. `app/c/[slug]/p/[pageId]/page.tsx`: BlockNote read-only.

#### Where

`apps/api/src/access/**`, `apps/api/src/portal/**`, `apps/api/src/email/**`, `apps/api/src/auth/**`, `apps/web/app/c/**`, `apps/web/app/dashboard/[slug]/settings/**`.

#### Acceptance criteria

- [ ] A listed email gets a code, signs in, and sees only shared Onboarding, Contract and Analysis pages.
- [ ] An unlisted email gets no email, and the response is identical (no way to tell which emails are listed).
- [ ] Unsharing a page hides it immediately; removing an email logs that client out.
- [ ] A client session calling any owner procedure gets `FORBIDDEN`.

#### Out of scope

Signing, comments, client edits.

#### Depends on

Subtask 6 — Add the BlockNote editor, autosave and S3 uploads

#### Technical notes

With `SMTP_URL` unset locally, print emails to the logs (alfred's behaviour). The Resend sending domain must be verified.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
