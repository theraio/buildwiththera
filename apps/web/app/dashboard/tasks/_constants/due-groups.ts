import type { DueGroupKey } from "~/app/dashboard/tasks/_types/due-group";

/** The groups of the My tasks view, most urgent first. */
export const DUE_GROUP_KEYS: DueGroupKey[] = [
  "overdue",
  "today",
  "week",
  "later",
  "none",
];

export const DUE_GROUP_LABELS: Record<DueGroupKey, string> = {
  overdue: "Overdue",
  today: "Today",
  week: "This week",
  later: "Later",
  none: "No date",
};
