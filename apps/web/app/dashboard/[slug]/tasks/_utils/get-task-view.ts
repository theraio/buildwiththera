import { TASK_VIEWS } from "~/app/dashboard/[slug]/tasks/_constants/task-views";
import type { TaskView } from "~/app/dashboard/[slug]/tasks/_types/task-view";

/**
 * Reads the tasks view from the page's `?view=` search param.
 *
 * @param value - The raw search param value.
 * @returns The view it names, or the board for anything else.
 */
export function getTaskView(value: string | string[] | undefined): TaskView {
  return TASK_VIEWS.find((view) => view === value) ?? TASK_VIEWS[0];
}
