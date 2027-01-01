import type { z } from "zod";
import type { TASK_PRIORITIES, TASK_STATUSES } from "./constants.ts";
import type {
  createTaskCommentInputSchema,
  createTaskInputSchema,
  listTaskCommentsInputSchema,
  listTasksInputSchema,
  moveTaskInputSchema,
  taskFieldsInputSchema,
  taskCommentBodyInputSchema,
  taskCommentIdInputSchema,
  taskCommentSchema,
  taskIdInputSchema,
  taskListItemSchema,
  taskSchema,
  taskSummarySchema,
  taskTitleInputSchema,
  updateTaskInputSchema,
} from "./schemas.ts";

export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskPriority = (typeof TASK_PRIORITIES)[number];
export type ListTasksInput = z.infer<typeof listTasksInputSchema>;
export type TaskTitleInput = z.infer<typeof taskTitleInputSchema>;
export type TaskFieldsInput = z.infer<typeof taskFieldsInputSchema>;
export type TaskIdInput = z.infer<typeof taskIdInputSchema>;
export type CreateTaskInput = z.input<typeof createTaskInputSchema>;
export type UpdateTaskInput = z.input<typeof updateTaskInputSchema>;
export type MoveTaskInput = z.infer<typeof moveTaskInputSchema>;
export type Task = z.infer<typeof taskSchema>;
export type TaskSummary = z.infer<typeof taskSummarySchema>;
export type TaskListItem = z.infer<typeof taskListItemSchema>;
export type TaskComment = z.infer<typeof taskCommentSchema>;
export type TaskCommentBodyInput = z.infer<typeof taskCommentBodyInputSchema>;
export type ListTaskCommentsInput = z.infer<typeof listTaskCommentsInputSchema>;
export type CreateTaskCommentInput = z.infer<
  typeof createTaskCommentInputSchema
>;
export type TaskCommentIdInput = z.infer<typeof taskCommentIdInputSchema>;
