import type { TaskItem } from "~/app/dashboard/_types/task";

export interface TaskShareProps {
  task: Pick<TaskItem, "id" | "client">;
}
