import type { TaskStatus } from "@thera/contracts/tasks";

/** The ids of each column's cards, top to bottom. */
export type BoardColumns = Record<TaskStatus, string[]>;

/** Where a card sits on the board. */
export interface CardPlace {
  status: TaskStatus;
  /** 0 = top of its column. */
  index: number;
}
