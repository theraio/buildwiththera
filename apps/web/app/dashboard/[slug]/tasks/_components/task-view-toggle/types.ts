import type { TaskView } from "~/app/dashboard/[slug]/tasks/_types/task-view";

export interface TaskViewToggleProps {
  /** The client's tasks page, e.g. `/dashboard/acme/tasks`. */
  tasksPath: string;
  view: TaskView;
}
