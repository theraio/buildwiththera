import {
  TASK_PRIORITY_DOT_CLASSES,
  TASK_PRIORITY_LABELS,
} from "~/app/dashboard/_constants/tasks";
import { cn } from "~/utils/cn";
import type { TaskPriorityLabelProps } from "./types";

export default function TaskPriorityLabel({
  priority,
}: TaskPriorityLabelProps) {
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden
        className={cn(
          "inline-block size-2 shrink-0 rounded-full",
          TASK_PRIORITY_DOT_CLASSES[priority],
        )}
      />
      {TASK_PRIORITY_LABELS[priority]}
    </span>
  );
}
