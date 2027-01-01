import { TASK_PRIORITIES } from "@thera/contracts/tasks";
import { TASK_PRIORITY_LABELS } from "~/app/dashboard/_constants/tasks";

export const PRIORITY_ITEMS = TASK_PRIORITIES.map((priority) => ({
  value: priority,
  label: TASK_PRIORITY_LABELS[priority],
}));

/** One property: its label on the left, the control on the right, help and errors under it. */
export const PROPERTY_ROW =
  "grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-4 gap-y-1 py-1 [&>label]:text-sm [&>label]:text-muted-foreground [&>span]:text-sm [&>span]:text-muted-foreground [&>p]:col-start-2";

/** Controls in the property list sit quietly until hovered or focused. */
export const QUIET_CONTROL =
  "h-9 w-fit min-w-40 border-transparent px-2 hover:border-input";
