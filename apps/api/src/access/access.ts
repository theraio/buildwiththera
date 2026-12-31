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
import { asc, count, eq, inArray } from "drizzle-orm";
import { isOwnerEmail } from "../auth/utils/owner.ts";
import { session, user, verification } from "../db/schemas/auth.ts";
import { client } from "../db/schemas/client.ts";
import { clientAccess } from "../db/schemas/client-access.ts";
import { isUniqueViolation } from "../db/utils.ts";
import { ownerProcedure, router } from "../trpc/trpc.ts";
import { OTP_IDENTIFIER_PREFIX } from "./constants.ts";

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

  // Removing an email logs that client out at once: the row goes (`clientProcedure` checks it on
  // every call), and so do the user's sessions and any pending code. A user with no access left to
  // any client is deleted too (a user's sessions and accounts cascade): nothing of a former client
  // stays in `auth.user`. They get a fresh user if they're ever added again.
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

        await tx
          .delete(verification)
          .where(
            eq(
              verification.identifier,
              `${OTP_IDENTIFIER_PREFIX}${removed.email}`,
            ),
          );
        const [stillListed] = await tx
          .select({ id: clientAccess.id })
          .from(clientAccess)
          .where(eq(clientAccess.email, removed.email))
          .limit(1);
        // Never the owner's user, whatever is in the table.
        if (!isOwnerEmail(removed.email, ctx.ownerEmail)) {
          if (stillListed) {
            // Still a client elsewhere: keep the user, end every session they hold.
            await tx
              .delete(session)
              .where(
                inArray(
                  session.userId,
                  tx
                    .select({ id: user.id })
                    .from(user)
                    .where(eq(user.email, removed.email)),
                ),
              );
          } else {
            await tx.delete(user).where(eq(user.email, removed.email));
          }
        }

        return { id: removed.id };
      }),
    ),
});
