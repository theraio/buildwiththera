import type { TaskItem } from "~/app/dashboard/_types/task";

export type DueGroupKey = "overdue" | "today" | "week" | "later" | "none";

export interface DueGroup {
  key: DueGroupKey;
  tasks: TaskItem[];
}
