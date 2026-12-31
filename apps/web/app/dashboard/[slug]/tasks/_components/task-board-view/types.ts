import type { TaskItem } from "~/app/dashboard/_types/task";

export interface TaskBoardViewProps {
  clientId: string;
  /** The client's tasks, in column order. */
  tasks: TaskItem[];
}
