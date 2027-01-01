import type { CommitWeek } from "@thera/contracts/github";

export interface WeekBarsProps {
  /** Oldest first. */
  weeks: CommitWeek[];
}
