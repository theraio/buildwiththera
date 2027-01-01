import { z } from "zod";
import { isStorableText, pageContentSchema } from "../pages/schemas.ts";
import {
  MAX_COMMENT_LENGTH,
  MAX_LABEL_LENGTH,
  MAX_LABELS,
  MAX_TASK_POSITION,
  MAX_TASK_TITLE_LENGTH,
  TASK_ERRORS,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from "./constants.ts";

const idSchema = z.uuid(TASK_ERRORS.idInvalid);

export const taskTitleSchema = z
  .string({ error: TASK_ERRORS.titleInvalid })
  .trim()
  .min(1, TASK_ERRORS.titleInvalid)
  .max(MAX_TASK_TITLE_LENGTH, TASK_ERRORS.titleInvalid)
  // Postgres refuses NUL (and lone surrogates) in text.
  .refine(isStorableText, TASK_ERRORS.titleInvalid);

const statusSchema = z.enum(TASK_STATUSES, TASK_ERRORS.statusInvalid);

const prioritySchema = z.enum(TASK_PRIORITIES, TASK_ERRORS.priorityInvalid);

// A calendar day (`2026-06-10`), not a moment: it has no time zone.
const dueDateSchema = z.iso.date(TASK_ERRORS.dueDateInvalid);

export const taskLabelsSchema = z
  .array(
    z
      .string({ error: TASK_ERRORS.labelsInvalid })
      .trim()
      .min(1, TASK_ERRORS.labelsInvalid)
      .max(MAX_LABEL_LENGTH, TASK_ERRORS.labelsInvalid)
      .refine(isStorableText, TASK_ERRORS.labelsInvalid),
    { error: TASK_ERRORS.labelsInvalid },
  )
  .max(MAX_LABELS, TASK_ERRORS.labelsInvalid)
  .transform((labels) => [...new Set(labels)]);

const positionSchema = z
  .number({ error: TASK_ERRORS.positionInvalid })
  .int(TASK_ERRORS.positionInvalid)
  .min(0, TASK_ERRORS.positionInvalid)
  // Far past any column; the server clamps to the last slot.
  .max(MAX_TASK_POSITION, TASK_ERRORS.positionInvalid);

/** The title field on its own, for the board's add-task form. */
export const taskTitleInputSchema = z.object({ title: taskTitleSchema });

/** The fields of a task the sheet edits as form fields: the description has its own editor. */
export const taskFieldsInputSchema = z.object({
  title: taskTitleSchema,
  priority: prioritySchema,
  dueDate: dueDateSchema.nullable(),
  labels: taskLabelsSchema,
});

// Without a client: the not-done tasks of every client.
export const listTasksInputSchema = z.object({
  clientId: z.uuid(TASK_ERRORS.idInvalid).optional(),
});

export const taskIdInputSchema = z.object({ id: idSchema });

// Lands last in its column.
export const createTaskInputSchema = z.object({
  clientId: z.uuid(TASK_ERRORS.idInvalid),
  title: taskTitleSchema,
  status: statusSchema.default("backlog"),
  priority: prioritySchema.default("medium"),
});

// Only the fields sent change; `description: null` and `dueDate: null` clear them. The column
// only changes through `move`.
export const updateTaskInputSchema = z.object({
  id: idSchema,
  title: taskTitleSchema.optional(),
  description: pageContentSchema.nullable().optional(),
  priority: prioritySchema.optional(),
  dueDate: dueDateSchema.nullable().optional(),
  labels: taskLabelsSchema.optional(),
});

// `position` is the card's index in the destination column (0 = top), clamped to the last slot.
export const moveTaskInputSchema = z.object({
  id: idSchema,
  status: statusSchema,
  position: positionSchema,
});

/** A task without its (large) description, which `task.get` returns. */
export const taskSummarySchema = z.object({
  id: z.uuid(),
  clientId: z.uuid(),
  title: z.string(),
  status: statusSchema,
  priority: prioritySchema,
  dueDate: z.string().nullable(),
  labels: z.array(z.string()),
  /** Sorts a column; gaps between neighbours are renumbered when they run out, so don't rely on the values. */
  position: z.number().int(),
  createdAt: z.date(),
});

export const taskSchema = taskSummarySchema.extend({
  description: z.array(z.unknown()).nullable(),
});

/** A task in a list: with the client it belongs to and how many comments it has. */
export const taskListItemSchema = taskSummarySchema.extend({
  client: z.object({ name: z.string(), slug: z.string() }),
  commentCount: z.number().int().min(0),
});

/** A comment's markdown text, trimmed. */
export const taskCommentBodySchema = z
  .string({ error: TASK_ERRORS.commentInvalid })
  .trim()
  .min(1, TASK_ERRORS.commentInvalid)
  .max(MAX_COMMENT_LENGTH, TASK_ERRORS.commentInvalid)
  .refine(isStorableText, TASK_ERRORS.commentInvalid);

/** The comment box on its own, for the task sheet's form. */
export const taskCommentBodyInputSchema = z.object({
  body: taskCommentBodySchema,
});

export const listTaskCommentsInputSchema = z.object({ taskId: idSchema });

export const createTaskCommentInputSchema = z.object({
  taskId: idSchema,
  body: taskCommentBodySchema,
});

export const taskCommentIdInputSchema = z.object({
  id: z.uuid(TASK_ERRORS.idInvalid),
});

export const taskCommentSchema = z.object({
  id: z.uuid(),
  taskId: z.uuid(),
  body: z.string(),
  createdAt: z.date(),
});
