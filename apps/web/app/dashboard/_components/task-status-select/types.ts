import type { TaskSummary } from "@thera/contracts/tasks";

export interface TaskStatusSelectProps {
  task: Pick<TaskSummary, "id" | "title" | "status">;
  className?: string;
}
