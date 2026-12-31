import { Badge } from "~/components/ui";
import {
  TASK_PRIORITY_BADGE_VARIANTS,
  TASK_PRIORITY_LABELS,
} from "~/app/dashboard/_constants/tasks";
import type { TaskPriorityBadgeProps } from "./types";

export default function TaskPriorityBadge({
  priority,
}: TaskPriorityBadgeProps) {
  return (
    <Badge variant={TASK_PRIORITY_BADGE_VARIANTS[priority]}>
      {TASK_PRIORITY_LABELS[priority]} priority
    </Badge>
  );
}
