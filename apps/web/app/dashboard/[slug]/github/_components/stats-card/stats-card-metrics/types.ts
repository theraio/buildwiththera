import type { GithubMetrics } from "@thera/contracts/github";

export interface StatsCardMetricsProps {
  /** `null` while there are no figures, e.g. a repository GitHub can't read. */
  metrics: GithubMetrics | null;
}
