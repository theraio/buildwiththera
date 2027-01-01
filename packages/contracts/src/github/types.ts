import type { z } from "zod";
import type {
  GITHUB_METRIC_GROUPS,
  GITHUB_REPO_STATUSES,
} from "./constants.ts";
import type {
  commitWeekSchema,
  githubMetricsSchema,
  githubRepoStatsSchema,
  githubStatsInputSchema,
  githubStatsSchema,
  installationRepoSchema,
  linkRepoInputSchema,
  linkedRepoSchema,
  unlinkRepoInputSchema,
} from "./schemas.ts";

export type GithubRepoStatus = (typeof GITHUB_REPO_STATUSES)[number];
export type GithubMetricGroup = (typeof GITHUB_METRIC_GROUPS)[number];
export type InstallationRepo = z.infer<typeof installationRepoSchema>;
export type LinkRepoInput = z.infer<typeof linkRepoInputSchema>;
export type UnlinkRepoInput = z.infer<typeof unlinkRepoInputSchema>;
export type GithubStatsInput = z.infer<typeof githubStatsInputSchema>;
export type LinkedRepo = z.infer<typeof linkedRepoSchema>;
export type CommitWeek = z.infer<typeof commitWeekSchema>;
export type GithubMetrics = z.infer<typeof githubMetricsSchema>;
export type GithubRepoStats = z.infer<typeof githubRepoStatsSchema>;
export type GithubStats = z.infer<typeof githubStatsSchema>;
