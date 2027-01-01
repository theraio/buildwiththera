import type { TaskSummary } from "@thera/contracts/tasks";

export interface TaskPrioritySelectProps {
  task: Pick<TaskSummary, "id" | "title" | "priority">;
  className?: string;
}
