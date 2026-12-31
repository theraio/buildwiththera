import type { GithubMetrics, GithubRepoStatus } from "@thera/contracts/github";
import type { ReactNode } from "react";

export interface StatsCardProps {
  /** Heading text: a repository, or the whole client. */
  title: string;
  status: GithubRepoStatus;
  /** An error key, when `status` is `error`. */
  error: string | null;
  metrics: GithubMetrics | null;
  /** An error key when some figures are unavailable; the others are still good. */
  warning?: string | null;
  /** Something to tell about the numbers, e.g. repos left out of a sum. */
  note?: string;
  /** Controls for the card, next to its heading. */
  action?: ReactNode;
}
