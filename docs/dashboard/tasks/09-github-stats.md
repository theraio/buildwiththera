# Subtask 9 — Add GitHub App repo linking and statistics

Phase 5 · SDD: [Integration Points](../SDD.md#integration-points), [Interface Contracts](../SDD.md#interface-contracts)

#### Context

Read-only GitHub statistics per client, mainly for reporting.

#### What to implement

- `github_repo` schema; `@octokit/app` client from `GITHUB_APP_ID` / `GITHUB_APP_PRIVATE_KEY`.
- `github` router: `installationRepos`, `link`, `unlink`, `stats`. Stats per repo and summed per client: commits per week (12 weeks, commit activity API), PRs opened vs merged, median time to merge, open vs closed issues, last activity. Cached in memory for 1 h.
- `app/dashboard/[slug]/github/page.tsx`: repo picker, stat tiles, weekly commits bar chart (use the `dataviz` skill).

#### Where

`apps/api/src/github/**`, `apps/api/src/db/schemas/github-repo.ts`, `packages/contracts/src/github/**`, `apps/web/app/dashboard/[slug]/github/**`.

#### Acceptance criteria

- [ ] Linking a repo the App can see shows its stats; unlinking removes it.
- [ ] Stats match GitHub for the same range.
- [ ] Two stats calls within an hour make one round of GitHub requests.

#### Out of scope

Webhooks, task sync, repo provisioning.

#### Depends on

Subtask 5 — Build the dashboard shell, client list and workspace sidebar

#### Technical notes

The commit activity API returns 202 while computing: retry with backoff, then show "computing…". Comment the cache: `shortcut: in-memory cache, move to a table if we scale out`.

#### Definition of done

- [ ] Implementation satisfies all acceptance criteria above
- [ ] Relevant unit or integration tests written and passing
- [ ] No new lint, type, or build errors introduced
- [ ] Code reviewed and approved by at least one teammate
- [ ] Any new public API or behavior is documented (inline or in relevant docs)
