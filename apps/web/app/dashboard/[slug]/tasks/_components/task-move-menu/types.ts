import type { TaskStatus } from "@thera/contracts/tasks";

export interface TaskMoveMenuProps {
  taskId: string;
  title: string;
  status: TaskStatus;
  /** The card's place in it (0 = top). */
  index: number;
  count: number;
  /** Called with the column and place to move to (`Infinity` = bottom); the menu closes first. */
  onMove: (status: TaskStatus, index: number) => void;
}
