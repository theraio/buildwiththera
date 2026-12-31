import type { TaskStatus } from "@thera/contracts/tasks";
import type { TaskItem } from "~/app/dashboard/_types/task";

export interface BoardColumnProps {
  clientId: string;
  status: TaskStatus;
  /** The ids of the column's cards, top to bottom. */
  taskIds: string[];
  tasksById: Map<string, TaskItem>;
  onOpenTask: (id: string) => void;
  /** Moves a card from its menu: to a column and place (`Infinity` = bottom). */
  onMoveTask: (id: string, status: TaskStatus, index: number) => void;
}
