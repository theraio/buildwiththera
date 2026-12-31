import { task } from "../db/schemas/task.ts";

/** Distance between neighbouring cards' positions, so a move usually rewrites one row. */
export const POSITION_GAP = 1000;

/** Positions are kept inside ±this, far from the `integer` limit; past it the column is renumbered. */
export const MAX_POSITION = 1_000_000_000;

/** Every task column but `description`, which is large and only `task.get` returns. */
export const TASK_SUMMARY_COLUMNS = {
  id: task.id,
  clientId: task.clientId,
  title: task.title,
  status: task.status,
  priority: task.priority,
  dueDate: task.dueDate,
  labels: task.labels,
  position: task.position,
  createdAt: task.createdAt,
};
