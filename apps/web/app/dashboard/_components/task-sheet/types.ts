import type { TaskItem } from "~/app/dashboard/_types/task";

export interface TaskSheetProps {
  /** The task to edit; the sheet is closed while it's `undefined`. */
  task: TaskItem | undefined;
  onOpenChange: (open: boolean) => void;
}
