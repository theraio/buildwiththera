import type { TaskStatus } from "@thera/contracts/tasks";

export interface AddTaskFormProps {
  clientId: string;
  /** The column the new task goes to (at the bottom). */
  status: TaskStatus;
}
