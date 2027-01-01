import {
  TASK_PRIORITIES,
  type TaskPriority,
  type TaskStatus,
} from "@thera/contracts/tasks";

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

// A marker beside the priority name, never the text colour (see TASK_STATUS_DOT_CLASSES).
// The palette has no yellow: high takes the brand orange, urgent the magenta family.
export const TASK_PRIORITY_DOT_CLASSES: Record<TaskPriority, string> = {
  low: "bg-gray-400",
  medium: "bg-blue-500",
  high: "bg-warning-500",
  urgent: "bg-error-500",
};

/** The priorities, highest first, the order priority menus list them in. */
export const TASK_PRIORITIES_HIGH_FIRST = [...TASK_PRIORITIES].reverse();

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
