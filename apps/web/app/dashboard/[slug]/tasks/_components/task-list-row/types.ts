import type { TaskItem } from "~/app/dashboard/_types/task";

export interface TaskListRowProps {
  task: TaskItem;
  /** Opens the task's sheet. */
  onOpen: (taskId: string) => void;
}
