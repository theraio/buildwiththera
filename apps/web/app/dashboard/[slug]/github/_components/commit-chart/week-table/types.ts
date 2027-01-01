import type { CommitWeek } from "@thera/contracts/github";

export interface WeekTableProps {
  /** Oldest first. */
  weeks: CommitWeek[];
}
