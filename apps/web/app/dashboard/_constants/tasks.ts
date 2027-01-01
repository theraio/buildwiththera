import {
  TASK_PRIORITIES,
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
  medium: "Normal",
  high: "High",
  urgent: "Urgent",
};

// The label says the priority; the badge style only reinforces it.
export const TASK_PRIORITY_BADGE_VARIANTS: Record<
  TaskPriority,
  NonNullable<BadgeProps["variant"]>
> = {
  low: "outline",
  medium: "secondary",
  high: "primary",
  urgent: "destructive",
};

/** The priorities, highest first, as options for a priority menu. */
export const TASK_PRIORITY_OPTIONS = [...TASK_PRIORITIES]
  .reverse()
  .map((priority) => ({
    value: priority,
    label: TASK_PRIORITY_LABELS[priority],
  }));

// A marker beside the status name, never the text colour: lime, orange and blue miss AA as text.
export const TASK_STATUS_DOT_CLASSES: Record<TaskStatus, string> = {
  backlog: "bg-gray-400",
  todo: "bg-foreground",
  in_progress: "bg-blue-500",
  review: "bg-violet-500",
  done: "bg-success-500",
};

/** The search param that holds the open task, so its URL can be shared. */
export const TASK_QUERY_PARAM = "task";
