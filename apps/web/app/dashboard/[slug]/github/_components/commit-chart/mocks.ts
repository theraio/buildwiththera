import type { CommitWeek } from "@thera/contracts/github";

/** Twelve weeks ending 2026-06-14, with a quiet stretch, a busy week and the current one. */
export const COMMIT_WEEKS_MOCK: CommitWeek[] = [
  0, 4, 0, 2, 9, 12, 7, 0, 3, 5, 1, 7,
].map((commits, index) => ({
  weekStart: new Date(Date.UTC(2026, 2, 29 + index * 7))
    .toISOString()
    .slice(0, 10),
  commits,
}));
