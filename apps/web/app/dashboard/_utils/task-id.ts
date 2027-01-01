/**
 * Gets the short ID a task is shown and referred to by, like ClickUp's.
 *
 * @param taskId - The task's UUID.
 * @returns Its first 8 characters after a `#`, e.g. `#7fb5d935`.
 */
export function getTaskShortId(taskId: string): string {
  return `#${taskId.slice(0, 8)}`;
}
