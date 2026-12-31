import {
  CLIENT_ERRORS,
  clientIdInputSchema,
  clientListItemSchema,
  clientSchema,
  createClientInputSchema,
  getClientInputSchema,
  updateClientInputSchema,
} from "@thera/contracts/clients";
import { TRPCError } from "@trpc/server";
import { eq, max } from "drizzle-orm";
import { isUniqueViolation } from "../db/utils.ts";
import { client } from "../db/schemas/client.ts";
import { page } from "../db/schemas/page.ts";
import { ownerProcedure, router } from "../trpc/trpc.ts";
import { TEMPLATE_PAGES } from "./constants.ts";
import { getAvailableSlug } from "./utils.ts";

function notFound() {
  return new TRPCError({ code: "NOT_FOUND", message: CLIENT_ERRORS.notFound });
}

function slugTaken() {
  return new TRPCError({
    code: "BAD_REQUEST",
    message: CLIENT_ERRORS.slugTaken,
  });
}

export const clientRouter = router({
  list: ownerProcedure
    .output(clientListItemSchema.array())
    .query(async ({ ctx }) => {
      const rows = await ctx.db
        .select({ client, lastPageUpdate: max(page.updatedAt) })
        .from(client)
        .leftJoin(page, eq(page.clientId, client.id))
        .groupBy(client.id);

      return rows
        .map(({ client: row, lastPageUpdate }) => ({
          ...row,
          // Tasks don't exist yet; the field is here so the UI contract is stable.
          openTaskCount: 0,
          lastActivity:
            lastPageUpdate && lastPageUpdate > row.updatedAt
              ? lastPageUpdate
              : row.updatedAt,
        }))
        .sort((a, b) => b.lastActivity.getTime() - a.lastActivity.getTime());
    }),

  get: ownerProcedure
    .input(getClientInputSchema)
    .output(clientSchema)
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select()
        .from(client)
        .where(eq(client.slug, input.slug));
      if (!row) throw notFound();
      return row;
    }),

  // The client and its template pages go in together or not at all.
  create: ownerProcedure
    .input(createClientInputSchema)
    .output(clientSchema)
    .mutation(async ({ ctx, input }) => {
      const slug = await getAvailableSlug(ctx.db, input.name);

      try {
        return await ctx.db.transaction(async (tx) => {
          const [created] = await tx
            .insert(client)
            .values({ ...input, slug })
            .returning();
          await tx.insert(page).values(
            TEMPLATE_PAGES.map((template, position) => ({
              ...template,
              clientId: created.id,
              position,
            })),
          );
          return created;
        });
      } catch (error) {
        // Another create took the slug between the lookup and the insert.
        if (isUniqueViolation(error)) throw slugTaken();
        throw error;
      }
    }),

  update: ownerProcedure
    .input(updateClientInputSchema)
    .output(clientSchema)
    .mutation(async ({ ctx, input }) => {
      const { id, ...values } = input;

      try {
        const [row] = await ctx.db
          .update(client)
          .set({ ...values, updatedAt: new Date() })
          .where(eq(client.id, id))
          .returning();
        if (!row) throw notFound();
        return row;
      } catch (error) {
        if (isUniqueViolation(error)) throw slugTaken();
        throw error;
      }
    }),

  // The client's pages go with it (`ON DELETE CASCADE`).
  delete: ownerProcedure
    .input(clientIdInputSchema)
    .output(clientIdInputSchema)
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .delete(client)
        .where(eq(client.id, input.id))
        .returning({ id: client.id });
      if (!row) throw notFound();
      return row;
    }),
});
