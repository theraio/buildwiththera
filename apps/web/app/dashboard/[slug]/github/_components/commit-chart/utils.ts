import type { CommitWeek } from "@thera/contracts/github";
import { getCommitTotal } from "~/app/dashboard/[slug]/github/_utils/get-commit-total";
import { formatDate, parseDateOnly } from "~/utils/date";
import { BAR_AREA_PX, LABEL_EVERY_WEEKS, MIN_BAR_PX } from "./constants";

/**
 * Formats a week's start for an axis or a table.
 *
 * @param weekStart - The week's Sunday as `YYYY-MM-DD`.
 * @returns e.g. `"Jun 14"`.
 */
export function formatWeekLabel(weekStart: string): string {
  return formatDate(parseDateOnly(weekStart), "MMM d") ?? weekStart;
}

/**
 * Sizes a bar against the busiest week, on a scale that starts at zero.
 *
 * @param commits - The week's commits.
 * @param max - The most commits in any week.
 * @returns The bar's height in pixels: 0 for no commits.
 */
export function getBarHeight(commits: number, max: number): number {
  if (commits === 0 || max === 0) return 0;
  return Math.max(MIN_BAR_PX, Math.round((commits / max) * BAR_AREA_PX));
}

/**
 * Picks the weeks that get an axis label: every other one, ending with the current week, so the
 * labels never touch.
 *
 * @param index - The week's position, oldest first.
 * @param count - How many weeks the chart has.
 * @returns Whether the week is labelled.
 */
export function isLabelledWeek(index: number, count: number): boolean {
  return (count - 1 - index) % LABEL_EVERY_WEEKS === 0;
}

/**
 * Describes the chart in a sentence, for assistive tech.
 *
 * @param weeks - The weeks, oldest first.
 * @returns The total and the busiest week.
 */
export function getChartSummary(weeks: CommitWeek[]): string {
  const peak = weeks.reduce<CommitWeek | undefined>(
    (best, week) => (week.commits > (best?.commits ?? 0) ? week : best),
    undefined,
  );
  const intro = `Commits per week over the last ${weeks.length} weeks: ${getCommitTotal(weeks)} in total`;

  return peak
    ? `${intro}. The busiest week started ${formatWeekLabel(peak.weekStart)} with ${peak.commits}.`
    : `${intro}.`;
}
