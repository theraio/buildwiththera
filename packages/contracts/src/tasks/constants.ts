// Error keys the task procedures return as the error's `message`. The web translates them.
export const TASK_ERRORS = {
  idInvalid: "tasks.idInvalid",
  titleInvalid: "tasks.titleInvalid",
  statusInvalid: "tasks.statusInvalid",
  priorityInvalid: "tasks.priorityInvalid",
  dueDateInvalid: "tasks.dueDateInvalid",
  labelsInvalid: "tasks.labelsInvalid",
  positionInvalid: "tasks.positionInvalid",
  notFound: "tasks.notFound",
  commentInvalid: "tasks.commentInvalid",
  commentNotFound: "tasks.commentNotFound",
} as const;

/** The board's columns, left to right. */
export const TASK_STATUSES = [
  "backlog",
  "todo",
  "in_progress",
  "review",
  "done",
] as const;

/** Lowest to highest: the order Postgres sorts the enum in. */
export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;

export const MAX_TASK_TITLE_LENGTH = 200;

export const MAX_LABELS = 10;

/** A comment is markdown text of at most this many characters. */
export const MAX_COMMENT_LENGTH = 10_000;

export const MAX_LABEL_LENGTH = 32;

/** Largest `position` `task.move` accepts; the server clamps it to the column's last slot. */
export const MAX_TASK_POSITION = 10_000;
