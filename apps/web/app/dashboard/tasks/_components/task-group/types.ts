import type { DueGroup } from "../../_types/due-group";

export interface TaskGroupProps {
  group: DueGroup;
  onOpenTask: (id: string) => void;
}
