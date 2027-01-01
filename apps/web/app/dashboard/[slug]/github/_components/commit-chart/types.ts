import type { CommitWeek } from "@thera/contracts/github";

export interface CommitChartProps {
  /** Oldest first. */
  weeks: CommitWeek[];
}
