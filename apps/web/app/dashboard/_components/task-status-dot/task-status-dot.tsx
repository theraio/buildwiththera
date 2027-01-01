import { TASK_STATUS_DOT_CLASSES } from "~/app/dashboard/_constants/tasks";
import { cn } from "~/utils/cn";
import type { TaskStatusDotProps } from "./types";

export default function TaskStatusDot({ status }: TaskStatusDotProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-2 shrink-0 rounded-full",
        TASK_STATUS_DOT_CLASSES[status],
      )}
    />
  );
}
