import type { CommitWeek } from "@thera/contracts/github";

/**
 * Adds up the commits of some weeks.
 *
 * @param weeks - The weeks of commits.
 * @returns The total.
 */
export function getCommitTotal(weeks: CommitWeek[]): number {
  return weeks.reduce((sum, week) => sum + week.commits, 0);
}
