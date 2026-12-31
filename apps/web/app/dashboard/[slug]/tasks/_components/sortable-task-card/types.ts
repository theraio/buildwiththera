import type { TaskStatus } from "@thera/contracts/tasks";
import type { TaskItem } from "~/app/dashboard/_types/task";

export interface SortableTaskCardProps {
  task: TaskItem;
  /** The card's place in its column (0 = top), and how many cards the column has. */
  index: number;
  count: number;
  onOpen: () => void;
  /** Moves the card from its menu: to a column and place (`Infinity` = bottom). */
  onMove: (status: TaskStatus, index: number) => void;
}
