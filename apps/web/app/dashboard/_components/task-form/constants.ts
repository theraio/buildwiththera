import { TASK_PRIORITIES } from "@thera/contracts/tasks";
import { TASK_PRIORITY_LABELS } from "../../_constants/tasks";

export const PRIORITY_ITEMS = TASK_PRIORITIES.map((priority) => ({
  value: priority,
  label: TASK_PRIORITY_LABELS[priority],
}));
