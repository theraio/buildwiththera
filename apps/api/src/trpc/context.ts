import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import type { Context as HonoContext } from "hono";
import type { Auth } from "../auth/types.ts";
import type { Context } from "./types.ts";

/**
 * Builds the `createContext` function called once per request: it reads the Better Auth session
 * from the request's cookie and loads `ctx.user`.
 *
 * @param auth - The Better Auth instance.
 * @param ownerEmail - The only email `ownerProcedure` accepts (`OWNER_EMAIL`, lowercased).
 * @returns The per-request context factory.
 */
export function createContextFactory(auth: Auth, ownerEmail: string | null) {
  return async (
    { resHeaders }: FetchCreateContextFnOptions,
    honoCtx: HonoContext,
  ): Promise<Context> => {
    // `null` for a missing, expired or revoked session, or a deleted user.
    const session = await auth.api.getSession({
      headers: honoCtx.req.raw.headers,
    });

    return {
      db: honoCtx.get("db"),
      user: session
        ? {
            id: session.user.id,
            email: session.user.email,
            name: session.user.name,
          }
        : null,
      ownerEmail,
      resHeaders,
    };
  };
}
