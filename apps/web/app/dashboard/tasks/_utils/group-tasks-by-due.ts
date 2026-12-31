import { DATE_FORMATS, formatDate, getEndOfWeek } from "~/utils/date";
import type { TaskItem } from "~/app/dashboard/_types/task";
import { DUE_GROUP_KEYS } from "~/app/dashboard/tasks/_constants/due-groups";
import type {
  DueGroup,
  DueGroupKey,
} from "~/app/dashboard/tasks/_types/due-group";

/**
 * Says how soon a task is due.
 *
 * @param dueDate - The due day as `YYYY-MM-DD`, or `null`.
 * @param now - The current moment; the week runs Monday to Sunday.
 * @returns `overdue` before today, `today`, `week` for the rest of this week, `later`, or `none`.
 */
export function getDueGroupKey(dueDate: string | null, now: Date): DueGroupKey {
  if (!dueDate) return "none";

  // `YYYY-MM-DD` strings sort like the days they name.
  const today = formatDate(now, DATE_FORMATS.ISO)!;
  const endOfWeek = formatDate(getEndOfWeek(now), DATE_FORMATS.ISO)!;
  if (dueDate < today) return "overdue";
  if (dueDate === today) return "today";
  return dueDate <= endOfWeek ? "week" : "later";
}

/**
 * Splits tasks into the My tasks groups, keeping their order within each.
 *
 * @param tasks - The tasks, already sorted (as `task.list` gives them).
 * @param now - The current moment.
 * @returns Every group, in display order, empty ones included.
 */
export function groupTasksByDue(tasks: TaskItem[], now: Date): DueGroup[] {
  const groups = DUE_GROUP_KEYS.map((key) => ({
    key,
    tasks: [] as TaskItem[],
  }));
  for (const task of tasks) {
    const key = getDueGroupKey(task.dueDate, now);
    groups.find((group) => group.key === key)?.tasks.push(task);
  }
  return groups;
}
