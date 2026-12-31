import type { TaskItem } from "~/app/dashboard/_types/task";

export interface TaskRowProps {
  task: TaskItem;
  onOpen: (id: string) => void;
}
