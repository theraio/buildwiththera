import {
  COMMIT_WEEKS,
  type GithubMetricGroup,
  type GithubMetrics,
} from "@thera/contracts/github";
import { getCommitTotal } from "~/app/dashboard/[slug]/github/_utils/get-commit-total";
import type { StatTileProps } from "~/app/dashboard/[slug]/github/_components/stat-tile";
import { formatRelativeTime } from "~/utils/date";
import {
  ACTIVITY_DETAIL,
  COMPUTING_DETAIL,
  COMPUTING_VALUE,
  HOURS_BEFORE_DAYS,
  HOURS_PER_DAY,
  ISSUE_DETAIL,
  NO_ACTIVITY_VALUE,
  PULL_REQUEST_DETAIL,
  UNAVAILABLE_VALUE,
} from "./constants";
import type { MergeTime, TileValue } from "./types";

/**
 * Formats a time to merge for a tile: hours up to two days, days after that.
 *
 * @param hours - The duration in hours, or `null` when no PR was merged.
 * @returns `text` is the short form shown (`"6.5 h"`, `"3.2 d"`, `"—"` for none); `label` spells it
 *   out for screen readers (`"6.5 hours"`, `"3.2 days"`, `"None"`).
 */
export function formatMergeTime(hours: number | null): MergeTime {
  if (hours === null) return { text: "—", label: "None" };
  if (hours < 1) return { text: "<1 h", label: "Less than 1 hour" };
  if (hours < HOURS_BEFORE_DAYS) {
    const value = Number(hours.toFixed(1));
    return {
      text: `${value} h`,
      label: `${value} ${value === 1 ? "hour" : "hours"}`,
    };
  }
  const value = Number((hours / HOURS_PER_DAY).toFixed(1));
  return {
    text: `${value} d`,
    label: `${value} ${value === 1 ? "day" : "days"}`,
  };
}

function isUnavailable(
  metrics: GithubMetrics,
  group: GithubMetricGroup,
): boolean {
  return metrics.unavailable.includes(group);
}

function getCountValue(
  metrics: GithubMetrics,
  group: GithubMetricGroup,
  count: number | null,
): TileValue {
  if (count === null || isUnavailable(metrics, group)) return UNAVAILABLE_VALUE;
  return { value: String(count) };
}

function getCommitsValue(metrics: GithubMetrics): TileValue {
  if (isUnavailable(metrics, "commits")) return UNAVAILABLE_VALUE;
  if (!metrics.weeks) return COMPUTING_VALUE;
  return { value: String(getCommitTotal(metrics.weeks)) };
}

function getCommitsDetail(metrics: GithubMetrics): string | undefined {
  if (isUnavailable(metrics, "commits")) return undefined;
  return metrics.weeks ? `Last ${COMMIT_WEEKS} weeks` : COMPUTING_DETAIL;
}

function getMergeTimeValue(metrics: GithubMetrics): TileValue {
  if (isUnavailable(metrics, "pullRequests")) return UNAVAILABLE_VALUE;
  const { text, label } = formatMergeTime(metrics.medianHoursToMerge);
  return { value: text, valueLabel: label };
}

function getActivityValue(metrics: GithubMetrics): TileValue {
  if (isUnavailable(metrics, "activity")) return UNAVAILABLE_VALUE;
  if (!metrics.lastActivityAt) return NO_ACTIVITY_VALUE;
  return { value: formatRelativeTime(metrics.lastActivityAt) };
}

/**
 * Turns a repository's figures into the tiles that show them. A figure whose group GitHub couldn't
 * give reads "Unavailable" while the other tiles keep their values.
 *
 * @param metrics - The figures of one repository, or the sum of all.
 * @returns The tiles, in the order they are shown.
 */
export function getMetricTiles(metrics: GithubMetrics): StatTileProps[] {
  return [
    {
      label: "Commits",
      ...getCommitsValue(metrics),
      detail: getCommitsDetail(metrics),
    },
    {
      label: "Pull requests opened",
      ...getCountValue(metrics, "pullRequests", metrics.prsOpened),
      detail: PULL_REQUEST_DETAIL,
    },
    {
      label: "Pull requests merged",
      ...getCountValue(metrics, "pullRequests", metrics.prsMerged),
      detail: PULL_REQUEST_DETAIL,
    },
    {
      label: "Median time to merge",
      ...getMergeTimeValue(metrics),
      detail: PULL_REQUEST_DETAIL,
    },
    {
      label: "Open issues",
      ...getCountValue(metrics, "issues", metrics.issuesOpen),
      detail: ISSUE_DETAIL,
    },
    {
      label: "Closed issues",
      ...getCountValue(metrics, "issues", metrics.issuesClosed),
      detail: ISSUE_DETAIL,
    },
    {
      label: "Last activity",
      ...getActivityValue(metrics),
      detail: ACTIVITY_DETAIL,
    },
  ];
}
