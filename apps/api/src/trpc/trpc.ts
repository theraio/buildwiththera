import { AUTH_ERRORS } from "@thera/contracts/auth";
import { COMMON_ERRORS } from "@thera/contracts/common";
import { PORTAL_ERRORS, portalPagesInputSchema } from "@thera/contracts/portal";
import { initTRPC, TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { ZodError } from "zod";
import { isOwnerEmail } from "../auth/utils/owner.ts";
import { client } from "../db/schemas/client.ts";
import { clientAccess } from "../db/schemas/client-access.ts";
import type { Context } from "./types.ts";
import { getFieldErrors } from "./utils.ts";

// No transformer: inputs and outputs are plain JSON. Send dates as ISO strings and parse them with
// `z.coerce.date()` if needed.
const t = initTRPC.context<Context>().create({
  // Never put stack traces in responses, whatever NODE_ENV says. Unexpected errors are logged
  // server-side.
  isDev: false,
  errorFormatter: ({ shape, error }) => {
    const isInvalidInput =
      error.code === "BAD_REQUEST" && error.cause instanceof ZodError;

    return {
      ...shape,
      // Never echo internals: an unexpected error's message can hold SQL or a stack detail, and
      // zod's is a dump of every issue. Clients get a key; the server logs the real error.
      message:
        error.code === "INTERNAL_SERVER_ERROR"
          ? COMMON_ERRORS.internal
          : isInvalidInput
            ? COMMON_ERRORS.invalidInput
            : shape.message,
      data: {
        ...shape.data,
        // Invalid input's zod messages (contract i18n keys), per field.
        fieldErrors: isInvalidInput ? getFieldErrors(error.cause) : null,
      },
    };
  },
});

/** Builds a tRPC router from a map of procedures and sub-routers. */
export const router = t.router;

/** Builds a server-side caller for a router, used by specs. */
export const createCallerFactory = t.createCallerFactory;

/**
 * A procedure anyone can call. **Only for endpoints that must work signed out** (today: the
 * health check). Everything else is `ownerProcedure`. Neither counts a rate limit itself: that's a
 * Hono middleware ahead of the tRPC handler (see `server.ts`).
 */
export const publicProcedure = t.procedure;

/**
 * A procedure for the owner only: `UNAUTHORIZED` without a session, `FORBIDDEN` when the signed-in
 * email isn't `OWNER_EMAIL`. Inside it, `ctx.user` is never `null`.
 */
export const ownerProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: AUTH_ERRORS.unauthorized,
    });
  }
  if (!isOwnerEmail(ctx.user.email, ctx.ownerEmail)) {
    throw new TRPCError({ code: "FORBIDDEN", message: AUTH_ERRORS.forbidden });
  }
  return next({ ctx: { ...ctx, user: ctx.user } });
});

/**
 * A procedure for a client of Thera, reading their own portal: the input must carry the client's
 * `slug`, and the session's email (lowercased) must have a `client_access` row for that client,
 * checked on every call (so removing the row locks them out at once, even before their sessions are
 * deleted). Inside it, `ctx.clientId` is that client's id.
 *
 * - `UNAUTHORIZED` without a session.
 * - `FORBIDDEN` for the owner: the owner uses the dashboard, never this path.
 * - `NOT_FOUND` for a slug that doesn't exist and for one the email has no access to, the same
 *   answer, so it can't be used to find out which clients exist.
 *
 * Portal procedures only read: never put a mutation behind it.
 */
export const clientProcedure = t.procedure.use(
  async ({ ctx, next, getRawInput }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: AUTH_ERRORS.unauthorized,
      });
    }
    if (isOwnerEmail(ctx.user.email, ctx.ownerEmail)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: AUTH_ERRORS.forbidden,
      });
    }

    const parsed = portalPagesInputSchema.safeParse(await getRawInput());
    if (!parsed.success) {
      // The procedure's own input check explains the error; this is only a guard.
      throw new TRPCError({
        code: "NOT_FOUND",
        message: PORTAL_ERRORS.notFound,
      });
    }
    const [row] = await ctx.db
      .select({ clientId: client.id })
      .from(client)
      .innerJoin(clientAccess, eq(clientAccess.clientId, client.id))
      .where(
        and(
          eq(client.slug, parsed.data.slug),
          eq(clientAccess.email, ctx.user.email.toLowerCase()),
        ),
      );
    if (!row) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: PORTAL_ERRORS.notFound,
      });
    }

    return next({
      ctx: { ...ctx, user: ctx.user, clientId: row.clientId },
    });
  },
);
