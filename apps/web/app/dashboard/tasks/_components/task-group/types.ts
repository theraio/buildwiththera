import type { DueGroup } from "~/app/dashboard/tasks/_types/due-group";

export interface TaskGroupProps {
  group: DueGroup;
  onOpenTask: (id: string) => void;
}
