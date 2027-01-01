import type { CommitWeek } from "@thera/contracts/github";

export interface WeekLabelsProps {
  /** Oldest first. */
  weeks: CommitWeek[];
}
