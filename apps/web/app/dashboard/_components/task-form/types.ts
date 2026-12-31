import type { UpdateTaskInput } from "@thera/contracts/tasks";
import type { TaskItem } from "~/app/dashboard/_types/task";

export interface TaskFormProps {
  /** The task as listed. Only its starting values are read: edits live in the form. */
  task: TaskItem;
  onDeleted: () => void;
}

/** What autosave sends: only the fields that changed. */
export type TaskPatch = Pick<
  UpdateTaskInput,
  "title" | "description" | "priority" | "dueDate" | "labels"
>;
