import { CLIENT_ERRORS } from "@thera/contracts/clients";
import {
  TASK_ERRORS,
  createTaskInputSchema,
  listTasksInputSchema,
  moveTaskInputSchema,
  taskIdInputSchema,
  taskListItemSchema,
  taskSchema,
  taskSummarySchema,
  updateTaskInputSchema,
} from "@thera/contracts/tasks";
import { TRPCError } from "@trpc/server";
import { asc, eq, ne, sql } from "drizzle-orm";
import { client } from "../db/schemas/client.ts";
import { task, taskComment } from "../db/schemas/task.ts";
import { ownerProcedure, router } from "../trpc/trpc.ts";
import { TASK_SUMMARY_COLUMNS } from "./constants.ts";
import { getSlotPosition } from "./utils.ts";

function notFound() {
  return new TRPCError({ code: "NOT_FOUND", message: TASK_ERRORS.notFound });
}

export const taskRouter = router({
  // One client: its board, column by column. None: every client's open tasks, most urgent first.
  list: ownerProcedure
    .input(listTasksInputSchema)
    .output(taskListItemSchema.array())
    .query(({ ctx, input }) =>
      ctx.db
        .select({
          ...TASK_SUMMARY_COLUMNS,
          client: { name: client.name, slug: client.slug },
          commentCount:
            sql<number>`(select count(*) from ${taskComment} where ${taskComment.taskId} = ${task.id})`.mapWith(
              Number,
            ),
        })
        .from(task)
        .innerJoin(client, eq(client.id, task.clientId))
        .where(
          input.clientId
            ? eq(task.clientId, input.clientId)
            : ne(task.status, "done"),
        )
        .orderBy(
          ...(input.clientId
            ? [asc(task.status), asc(task.position)]
            : [
                sql`${task.dueDate} asc nulls last`,
                sql`${task.priority} desc`,
                asc(task.createdAt),
              ]),
          asc(task.id),
        ),
    ),

  // The only procedure that returns `description`: the list leaves it out.
  get: ownerProcedure
    .input(taskIdInputSchema)
    .output(taskSchema)
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({ ...TASK_SUMMARY_COLUMNS, description: task.description })
        .from(task)
        .where(eq(task.id, input.id));
      if (!row) throw notFound();
      return row;
    }),

  // Lands last in its column.
  create: ownerProcedure
    .input(createTaskInputSchema)
    .output(taskSummarySchema)
    .mutation(({ ctx, input }) =>
      ctx.db.transaction(async (tx) => {
        // Locks the client's board, so two creates can't take the same position.
        const [owner] = await tx
          .select({ id: client.id })
          .from(client)
          .where(eq(client.id, input.clientId))
          .for("update");
        if (!owner) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: CLIENT_ERRORS.notFound,
          });
        }

        const position = await getSlotPosition(
          tx,
          input.clientId,
          input.status,
          null,
          Number.POSITIVE_INFINITY,
        );
        const [created] = await tx
          .insert(task)
          .values({ ...input, position })
          .returning(TASK_SUMMARY_COLUMNS);
        return created;
      }),
    ),

  update: ownerProcedure
    .input(updateTaskInputSchema)
    .output(taskSummarySchema)
    .mutation(async ({ ctx, input }) => {
      const { id, ...values } = input;
      // Drizzle refuses an update with nothing to set.
      const [row] = Object.values(values).every((value) => value === undefined)
        ? await ctx.db
            .select(TASK_SUMMARY_COLUMNS)
            .from(task)
            .where(eq(task.id, id))
        : await ctx.db
            .update(task)
            .set(values)
            .where(eq(task.id, id))
            .returning(TASK_SUMMARY_COLUMNS);
      if (!row) throw notFound();
      return row;
    }),

  // Only the moved card is rewritten, unless the column has no gap left at its slot.
  move: ownerProcedure
    .input(moveTaskInputSchema)
    .output(taskSummarySchema)
    .mutation(({ ctx, input }) =>
      ctx.db.transaction(async (tx) => {
        const [target] = await tx
          .select({ clientId: task.clientId })
          .from(task)
          .where(eq(task.id, input.id));
        if (!target) throw notFound();

        // Locks the client's board, so concurrent moves can't land on the same position.
        await tx
          .select({ id: client.id })
          .from(client)
          .where(eq(client.id, target.clientId))
          .for("update");

        const position = await getSlotPosition(
          tx,
          target.clientId,
          input.status,
          input.id,
          input.position,
        );
        const [moved] = await tx
          .update(task)
          .set({ status: input.status, position })
          .where(eq(task.id, input.id))
          .returning(TASK_SUMMARY_COLUMNS);
        // Deleted since the lookup: the transaction rolls back any renumbering.
        if (!moved) throw notFound();
        return moved;
      }),
    ),

  delete: ownerProcedure
    .input(taskIdInputSchema)
    .output(taskIdInputSchema)
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .delete(task)
        .where(eq(task.id, input.id))
        .returning({ id: task.id });
      if (!row) throw notFound();
      return row;
    }),
});
