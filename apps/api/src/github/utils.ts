import {
  COMMIT_WEEKS,
  GITHUB_ERRORS,
  GITHUB_METRIC_GROUPS,
  type CommitWeek,
  type GithubMetrics,
} from "@thera/contracts/github";
import { MS_PER_DAY, MS_PER_HOUR } from "./constants.ts";
import { commitActivitySchema } from "./schemas.ts";
import type { RepoData } from "./types.ts";

/**
 * The Sunday 00:00 UTC that starts a date's week, GitHub's week for the commit activity.
 *
 * @param date - Any moment.
 * @returns The week's start.
 */
export function getWeekStart(date: Date): Date {
  const day = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  return new Date(day.getTime() - day.getUTCDay() * MS_PER_DAY);
}

/**
 * Lays GitHub's commit activity out as the last `COMMIT_WEEKS` weeks, the current one included.
 *
 * @param data - The `stats/commit_activity` body: weeks of `{ week, total }`, `week` being a Unix
 *   timestamp in seconds. Anything else (an empty repo answers no content) counts as no commits.
 * @param now - The current moment.
 * @returns One entry per week, oldest first, with 0 for a week GitHub didn't list.
 */
export function getCommitWeeks(data: unknown, now: Date): CommitWeek[] {
  const parsed = commitActivitySchema.safeParse(data);
  const totals = new Map(
    (parsed.success ? parsed.data : []).map((entry) => [
      entry.week * 1000,
      entry.total,
    ]),
  );
  const current = getWeekStart(now).getTime();

  return Array.from({ length: COMMIT_WEEKS }, (_, index) => {
    const start = current - (COMMIT_WEEKS - 1 - index) * 7 * MS_PER_DAY;
    return {
      weekStart: new Date(start).toISOString().slice(0, 10),
      commits: totals.get(start) ?? 0,
    };
  });
}

/**
 * The median of some numbers: the middle one, or the mean of the two middle ones when there is an
 * even count.
 *
 * @param values - The numbers, in any order.
 * @returns The median, or `null` for none.
 */
export function getMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = values.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Counts the pull requests opened and merged since a moment.
 *
 * @param pulls - Pull requests with their `created_at` and `merged_at`.
 * @param since - Start of the window.
 * @returns How many were opened and merged in the window, and the hours each merged one took.
 */
export function getPullRequestStats(
  pulls: { created_at: string; merged_at: string | null }[],
  since: Date,
): { opened: number; merged: number; mergeHours: number[] } {
  const start = since.getTime();
  const mergeHours = pulls.flatMap((pull) =>
    pull.merged_at && Date.parse(pull.merged_at) >= start
      ? [
          (Date.parse(pull.merged_at) - Date.parse(pull.created_at)) /
            MS_PER_HOUR,
        ]
      : [],
  );
  return {
    opened: pulls.filter((pull) => Date.parse(pull.created_at) >= start).length,
    merged: mergeHours.length,
    mergeHours,
  };
}

/**
 * Rounds hours to one decimal.
 *
 * @param hours - A duration in hours, or `null`.
 * @returns The rounded duration, or `null`.
 */
export function roundHours(hours: number | null): number | null {
  return hours === null ? null : Math.round(hours * 10) / 10;
}

/**
 * Adds numbers that may be missing.
 *
 * @param values - The numbers, `null` for one GitHub couldn't give.
 * @returns The sum of the present ones, or `null` when none is.
 */
function sumPresent(values: (number | null)[]): number | null {
  const present = values.filter((value): value is number => value !== null);
  return present.length === 0
    ? null
    : present.reduce((sum, value) => sum + value, 0);
}

/**
 * Adds up the metrics of several repos.
 *
 * @param repos - Data of the repos that answered.
 * @returns The sums over what each repo could give, with the median over every repo's merged PRs
 *   and the latest activity; `null` for no repos. A figure is `null`, and its group `unavailable`,
 *   only when no repo could give it; `weeks` sums only the repos that have them.
 */
export function getTotals(repos: RepoData[]): GithubMetrics | null {
  if (repos.length === 0) return null;
  const withWeeks = repos.flatMap(({ metrics }) =>
    metrics.weeks ? [metrics.weeks] : [],
  );
  const activity = repos.flatMap(({ metrics }) =>
    metrics.lastActivityAt ? [metrics.lastActivityAt] : [],
  );
  const column = (pick: (metrics: GithubMetrics) => number | null) =>
    sumPresent(repos.map(({ metrics }) => pick(metrics)));

  return {
    weeks:
      withWeeks.length === 0
        ? null
        : withWeeks[0].map((week, index) => ({
            weekStart: week.weekStart,
            commits: withWeeks.reduce(
              (sum, weeks) => sum + weeks[index].commits,
              0,
            ),
          })),
    prsOpened: column((metrics) => metrics.prsOpened),
    prsMerged: column((metrics) => metrics.prsMerged),
    medianHoursToMerge: roundHours(
      getMedian(repos.flatMap(({ mergeHours }) => mergeHours)),
    ),
    issuesOpen: column((metrics) => metrics.issuesOpen),
    issuesClosed: column((metrics) => metrics.issuesClosed),
    lastActivityAt:
      activity.toSorted((a, b) => Date.parse(b) - Date.parse(a))[0] ?? null,
    unavailable: GITHUB_METRIC_GROUPS.filter((group) =>
      repos.every(({ metrics }) => metrics.unavailable.includes(group)),
    ),
  };
}

/**
 * Maps over items running at most `limit` calls at once.
 *
 * @param items - The items.
 * @param limit - Most calls in flight.
 * @param fn - Called with each item; its result is kept in the item's place.
 * @returns The results in the items' order. It rejects if any call does.
 */
export async function mapWithLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await fn(items[index]);
      }
    }),
  );
  return results;
}

/**
 * Turns a failed GitHub request into the key a repo's `error` carries.
 *
 * @param error - What the request threw (Octokit's `RequestError` has `status` and `response.headers`).
 * @returns `github.repoUnavailable` for a repo that's gone or no longer installed,
 *   `github.rateLimited` for a rate limit, `github.requestFailed` for anything else.
 */
export function getErrorKey(error: unknown): string {
  const { status, response } = (error ?? {}) as {
    status?: unknown;
    response?: { headers?: Record<string, unknown> };
  };
  if (
    status === 429 ||
    (status === 403 && response?.headers?.["x-ratelimit-remaining"] === "0")
  ) {
    return GITHUB_ERRORS.rateLimited;
  }
  return status === 404 || status === 403
    ? GITHUB_ERRORS.repoUnavailable
    : GITHUB_ERRORS.requestFailed;
}
