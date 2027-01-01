import {
  date,
  index,
  integer,
  jsonb,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { appSchema, client } from "./client.ts";

// Same values as `TASK_STATUSES` and `TASK_PRIORITIES` in @thera/contracts (not imported, see
// `clientStatus`). The order is the board's, and what `ORDER BY` sorts the enum by.
export const taskStatus = appSchema.enum("task_status", [
  "backlog",
  "todo",
  "in_progress",
  "review",
  "done",
]);

export const taskPriority = appSchema.enum("task_priority", [
  "low",
  "medium",
  "high",
  "urgent",
]);

// A card on a client's board. Cards of a column are ordered by `position`.
export const task = appSchema.table(
  "task",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id")
      .notNull()
      .references(() => client.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    // BlockNote's blocks.
    description: jsonb("description").$type<unknown[]>(),
    status: taskStatus("status").notNull().default("backlog"),
    priority: taskPriority("priority").notNull().default("medium"),
    // A calendar day as `YYYY-MM-DD`, with no time zone.
    dueDate: date("due_date", { mode: "string" }),
    labels: text("labels").array().notNull().default([]),
    // Gaps of `POSITION_GAP` apart, so a move rewrites one row; see `getSlotPosition`.
    position: integer("position").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("task_client_id_index").on(table.clientId)],
);

// The owner's internal notes on a task, oldest first. Never shown in the client portal.
export const taskComment = appSchema.table(
  "task_comment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    taskId: uuid("task_id")
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    // Markdown text.
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("task_comment_task_id_index").on(table.taskId)],
);
