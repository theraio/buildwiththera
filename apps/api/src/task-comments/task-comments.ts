import {
  TASK_ERRORS,
  createTaskCommentInputSchema,
  listTaskCommentsInputSchema,
  taskCommentIdInputSchema,
  taskCommentSchema,
} from "@thera/contracts/tasks";
import { TRPCError } from "@trpc/server";
import { asc, eq } from "drizzle-orm";
import { task, taskComment } from "../db/schemas/task.ts";
import { ownerProcedure, router } from "../trpc/trpc.ts";
import { TASK_COMMENT_COLUMNS } from "./constants.ts";

export const taskCommentRouter = router({
  // Oldest first, like a conversation.
  list: ownerProcedure
    .input(listTaskCommentsInputSchema)
    .output(taskCommentSchema.array())
    .query(({ ctx, input }) =>
      ctx.db
        .select(TASK_COMMENT_COLUMNS)
        .from(taskComment)
        .where(eq(taskComment.taskId, input.taskId))
        .orderBy(asc(taskComment.createdAt), asc(taskComment.id)),
    ),

  create: ownerProcedure
    .input(createTaskCommentInputSchema)
    .output(taskCommentSchema)
    .mutation(({ ctx, input }) =>
      ctx.db.transaction(async (tx) => {
        // Locks the task, so it can't be deleted between the check and the insert.
        const [target] = await tx
          .select({ id: task.id })
          .from(task)
          .where(eq(task.id, input.taskId))
          .for("update");
        if (!target) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: TASK_ERRORS.notFound,
          });
        }

        const [created] = await tx
          .insert(taskComment)
          .values(input)
          .returning(TASK_COMMENT_COLUMNS);
        return created;
      }),
    ),

  delete: ownerProcedure
    .input(taskCommentIdInputSchema)
    .output(taskCommentIdInputSchema)
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .delete(taskComment)
        .where(eq(taskComment.id, input.id))
        .returning({ id: taskComment.id });
      if (!row) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: TASK_ERRORS.commentNotFound,
        });
      }
      return row;
    }),
});
