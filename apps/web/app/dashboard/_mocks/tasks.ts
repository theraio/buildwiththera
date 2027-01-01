import type { TaskItem } from "~/app/dashboard/_types/task";

/**
 * Builds a task as `task.list` returns it, with the given fields changed.
 *
 * @param fields - What to change; `id` is required, the rest has defaults.
 * @returns The task.
 */
export function makeTask(
  fields: Partial<TaskItem> & Pick<TaskItem, "id">,
): TaskItem {
  return {
    clientId: "client-1",
    title: `Task ${fields.id}`,
    status: "todo",
    priority: "medium",
    dueDate: null,
    labels: [],
    position: 1000,
    createdAt: "2026-01-01T00:00:00.000Z",
    client: { name: "Acme Corp", slug: "acme" },
    commentCount: 0,
    ...fields,
  };
}
