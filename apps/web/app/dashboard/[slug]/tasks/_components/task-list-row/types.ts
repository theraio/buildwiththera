import type { ReactNode } from "react";
import type { TaskItem } from "~/app/dashboard/_types/task";

export interface TaskListRowProps {
  task: TaskItem;
  /** The grip: a button the sortable row makes draggable, or a plain icon on the drag overlay. */
  handle: ReactNode;
  /** The row's "Move" menu. Left out on the drag overlay. */
  menu?: ReactNode;
  /** Opens the task's sheet. Left out on the drag overlay. */
  onOpen?: () => void;
  /** `placeholder` marks where the dragged row came from; `overlay` is the copy that follows the pointer. */
  state?: "idle" | "placeholder" | "overlay";
}
