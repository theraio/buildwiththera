import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskStatus,
} from "@thera/contracts/tasks";
import type { BadgeProps } from "~/components/ui";

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  backlog: "Backlog",
  todo: "Todo",
  in_progress: "In progress",
  review: "Review",
  done: "Done",
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

// The label says the priority; the badge style only reinforces it.
export const TASK_PRIORITY_BADGE_VARIANTS: Record<
  TaskPriority,
  NonNullable<BadgeProps["variant"]>
> = {
  low: "outline",
  medium: "secondary",
  high: "primary",
};

/** The columns, as options for a status menu. */
export const TASK_STATUS_OPTIONS = TASK_STATUSES.map((status) => ({
  value: status,
  label: TASK_STATUS_LABELS[status],
}));

/** The priorities, highest first, as options for a priority menu. */
export const TASK_PRIORITY_OPTIONS = [...TASK_PRIORITIES]
  .reverse()
  .map((priority) => ({
    value: priority,
    label: TASK_PRIORITY_LABELS[priority],
  }));
