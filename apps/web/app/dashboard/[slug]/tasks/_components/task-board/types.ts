import type { TaskView } from "~/app/dashboard/[slug]/tasks/_types/task-view";

export interface TaskBoardProps {
  clientId: string;
  view: TaskView;
}
