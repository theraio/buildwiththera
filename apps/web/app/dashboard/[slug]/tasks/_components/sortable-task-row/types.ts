import type { TaskStatus } from "@thera/contracts/tasks";
import type { TaskItem } from "~/app/dashboard/_types/task";

export interface SortableTaskRowProps {
  task: TaskItem;
  /** The row's place in its status group. */
  index: number;
  /** How many rows the group has. */
  count: number;
  onOpen: () => void;
  onMove: (status: TaskStatus, index: number) => void;
}
