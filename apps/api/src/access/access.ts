import {
  ACCESS_ERRORS,
  MAX_ACCESS_PER_CLIENT,
  accessIdInputSchema,
  accessSchema,
  addAccessInputSchema,
  listAccessInputSchema,
} from "@thera/contracts/access";
import { CLIENT_ERRORS } from "@thera/contracts/clients";
import { TRPCError } from "@trpc/server";
import { asc, count, eq } from "drizzle-orm";
import { isOwnerEmail } from "../auth/utils/owner.ts";
import { client } from "../db/schemas/client.ts";
import { clientAccess } from "../db/schemas/client-access.ts";
import { isUniqueViolation } from "../db/utils.ts";
import { ownerProcedure, router } from "../trpc/trpc.ts";
import { endAccess } from "./utils.ts";

export const accessRouter = router({
  list: ownerProcedure
    .input(listAccessInputSchema)
    .output(accessSchema.array())
    .query(({ ctx, input }) =>
      ctx.db
        .select()
        .from(clientAccess)
        .where(eq(clientAccess.clientId, input.clientId))
        .orderBy(asc(clientAccess.createdAt), asc(clientAccess.id)),
    ),

  add: ownerProcedure
    .input(addAccessInputSchema)
    .output(accessSchema)
    .mutation(async ({ ctx, input }) => {
      // The owner never signs in by code: a code for their email would open an owner session.
      if (isOwnerEmail(input.email, ctx.ownerEmail)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: ACCESS_ERRORS.emailReserved,
        });
      }
      const [owner] = await ctx.db
        .select({ id: client.id })
        .from(client)
        .where(eq(client.id, input.clientId));
      if (!owner) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: CLIENT_ERRORS.notFound,
        });
      }
      const [{ total }] = await ctx.db
        .select({ total: count() })
        .from(clientAccess)
        .where(eq(clientAccess.clientId, input.clientId));
      if (total >= MAX_ACCESS_PER_CLIENT) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: ACCESS_ERRORS.limitReached,
        });
      }

      try {
        const [created] = await ctx.db
          .insert(clientAccess)
          .values({ clientId: input.clientId, email: input.email })
          .returning();
        return created;
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: ACCESS_ERRORS.emailTaken,
          });
        }
        throw error;
      }
    }),

  // Removing an email logs that client out at once: `clientProcedure` checks the row on every call.
  remove: ownerProcedure
    .input(accessIdInputSchema)
    .output(accessIdInputSchema)
    .mutation(({ ctx, input }) =>
      ctx.db.transaction(async (tx) => {
        const [removed] = await tx
          .delete(clientAccess)
          .where(eq(clientAccess.id, input.id))
          .returning({ id: clientAccess.id, email: clientAccess.email });
        if (!removed) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: ACCESS_ERRORS.notFound,
          });
        }

        await endAccess(tx, removed.email, ctx.ownerEmail);
        return { id: removed.id };
      }),
    ),
});
