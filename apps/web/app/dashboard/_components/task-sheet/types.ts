import type { TaskItem } from "../../_types/task";

export interface TaskSheetProps {
  /** The task to edit; the sheet is closed while it's `undefined`. */
  task: TaskItem | undefined;
  onOpenChange: (open: boolean) => void;
}
