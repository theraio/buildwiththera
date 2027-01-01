import type { TaskItem } from "~/app/dashboard/_types/task";
import type { TaskView } from "~/app/dashboard/[slug]/tasks/_types/task-view";

export interface TaskBoardViewProps {
  clientId: string;
  /** The client's tasks, in column order. */
  tasks: TaskItem[];
  /** Columns side by side, or status groups of rows: both drag the same way. */
  view: TaskView;
}
