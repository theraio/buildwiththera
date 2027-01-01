import { taskComment } from "../db/schemas/task.ts";

/** What every comment procedure returns. */
export const TASK_COMMENT_COLUMNS = {
  id: taskComment.id,
  taskId: taskComment.taskId,
  body: taskComment.body,
  createdAt: taskComment.createdAt,
};
