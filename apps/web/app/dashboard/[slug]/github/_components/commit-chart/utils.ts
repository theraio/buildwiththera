import type { CommitWeek } from "@thera/contracts/github";
import { formatDate, parseDateOnly } from "~/utils/date";
import { BAR_AREA_PX, MIN_BAR_PX } from "./constants";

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
 * Describes the chart in a sentence, for assistive tech.
 *
 * @param weeks - The weeks, oldest first.
 * @returns The total and the busiest week.
 */
export function getChartSummary(weeks: CommitWeek[]): string {
  const total = weeks.reduce((sum, week) => sum + week.commits, 0);
  const peak = weeks.reduce<CommitWeek | undefined>(
    (best, week) => (week.commits > (best?.commits ?? 0) ? week : best),
    undefined,
  );
  const intro = `Commits per week over the last ${weeks.length} weeks: ${total} in total`;

  return peak
    ? `${intro}. The busiest week started ${formatWeekLabel(peak.weekStart)} with ${peak.commits}.`
    : `${intro}.`;
}
