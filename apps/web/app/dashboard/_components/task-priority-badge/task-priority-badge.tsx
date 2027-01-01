import { Badge } from "~/components/ui";
import {
  TASK_PRIORITY_DOT_CLASSES,
  TASK_PRIORITY_LABELS,
} from "~/app/dashboard/_constants/tasks";
import { cn } from "~/utils/cn";
import type { TaskPriorityBadgeProps } from "./types";

// A neutral badge with a coloured dot, the pattern DESIGN.md gives service badges.
export default function TaskPriorityBadge({
  priority,
}: TaskPriorityBadgeProps) {
  return (
    <Badge variant="outline" className="gap-1.5">
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          TASK_PRIORITY_DOT_CLASSES[priority],
        )}
      />
      {TASK_PRIORITY_LABELS[priority]} priority
    </Badge>
  );
}
