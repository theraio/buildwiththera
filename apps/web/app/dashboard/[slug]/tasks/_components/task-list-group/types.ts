import type { TaskStatus } from "@thera/contracts/tasks";
import type { ReactNode } from "react";
import type { TaskItem } from "~/app/dashboard/_types/task";

export interface TaskListGroupProps {
  status: TaskStatus;
  /** This status's tasks, in board order. */
  tasks: TaskItem[];
  onOpenTask: (taskId: string) => void;
  /** The form that adds a task with this status. */
  addTask: ReactNode;
}
