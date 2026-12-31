import { AUTH_ERRORS } from "@thera/contracts/auth";
import { COMMON_ERRORS } from "@thera/contracts/common";
import { initTRPC, TRPCError } from "@trpc/server";
import { ZodError } from "zod";
import { isOwnerEmail } from "../auth/utils/owner.ts";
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
