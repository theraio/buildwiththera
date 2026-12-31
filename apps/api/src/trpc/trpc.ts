import { COMMON_ERRORS } from "@thera/contracts/common";
import { initTRPC } from "@trpc/server";
import { ZodError } from "zod";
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
 * A procedure anyone can call. Every procedure is public until auth lands; from then on, only
 * endpoints that must work signed out should use it.
 */
export const publicProcedure = t.procedure;
