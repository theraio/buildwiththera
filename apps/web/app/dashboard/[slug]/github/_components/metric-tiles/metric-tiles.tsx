import {
  COMMIT_WEEKS,
  PULL_REQUEST_WINDOW_DAYS,
  type GithubMetricGroup,
} from "@thera/contracts/github";
import { formatRelativeTime } from "~/utils/date";
import { formatMergeTime } from "../../_utils/format-merge-time";
import { getCommitTotal } from "../../_utils/get-commit-total";
import StatTile from "../stat-tile";
import type { MetricTilesProps } from "./types";

export default function MetricTiles({ metrics }: MetricTilesProps) {
  const windowLabel = `Last ${PULL_REQUEST_WINDOW_DAYS} days`;
  const isUnavailable = (group: GithubMetricGroup) =>
    metrics.unavailable.includes(group);
  // What a figure shows when GitHub couldn't give its group; the rest of the tiles stay good.
  const unavailable = { value: "Unavailable", muted: true } as const;
  const count = (group: GithubMetricGroup, value: number | null) =>
    value === null || isUnavailable(group)
      ? unavailable
      : { value: String(value) };
  const mergeTime = formatMergeTime(metrics.medianHoursToMerge);

  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <StatTile
        label="Commits"
        {...(isUnavailable("commits")
          ? unavailable
          : metrics.weeks
            ? { value: String(getCommitTotal(metrics.weeks)) }
            : { value: "…", valueLabel: "Loading" })}
        detail={
          metrics.weeks && !isUnavailable("commits")
            ? `Last ${COMMIT_WEEKS} weeks`
            : isUnavailable("commits")
              ? undefined
              : "Still computing"
        }
      />
      <StatTile
        label="Pull requests opened"
        {...count("pullRequests", metrics.prsOpened)}
        detail={windowLabel}
      />
      <StatTile
        label="Pull requests merged"
        {...count("pullRequests", metrics.prsMerged)}
        detail={windowLabel}
      />
      <StatTile
        label="Median time to merge"
        {...(isUnavailable("pullRequests")
          ? unavailable
          : { value: mergeTime.text, valueLabel: mergeTime.label })}
        detail={windowLabel}
      />
      <StatTile
        label="Open issues"
        {...count("issues", metrics.issuesOpen)}
        detail="Pull requests excluded"
      />
      <StatTile
        label="Closed issues"
        {...count("issues", metrics.issuesClosed)}
        detail="Pull requests excluded"
      />
      <StatTile
        label="Last activity"
        {...(isUnavailable("activity")
          ? unavailable
          : metrics.lastActivityAt
            ? { value: formatRelativeTime(metrics.lastActivityAt) }
            : { value: "—", valueLabel: "None" })}
        detail="Last push"
      />
    </dl>
  );
}
