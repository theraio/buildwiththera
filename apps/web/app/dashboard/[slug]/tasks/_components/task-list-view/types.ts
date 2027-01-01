import type { TaskItem } from "~/app/dashboard/_types/task";

export interface TaskListViewProps {
  clientId: string;
  /** The client's tasks, in board order. */
  tasks: TaskItem[];
}
