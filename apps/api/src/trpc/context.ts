import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import type { Context as HonoContext } from "hono";
import type { Auth } from "../auth/types.ts";
import { getSessionUser } from "../auth/utils/session-user.ts";
import type { Storage } from "../files/types.ts";
import type { GitHub } from "../github/types.ts";
import type { Context } from "./types.ts";

/**
 * Builds the `createContext` function called once per request: it reads the Better Auth session
 * from the request's cookie and loads `ctx.user`.
 *
 * @param auth - The Better Auth instance.
 * @param ownerEmail - The only email `ownerProcedure` accepts (`OWNER_EMAIL`, lowercased).
 * @param storage - The S3 uploads, or `null` when they're disabled.
 * @param github - The GitHub App client, or `null` when it isn't configured.
 * @returns The per-request context factory.
 */
export function createContextFactory(
  auth: Auth,
  ownerEmail: string | null,
  storage: Storage | null,
  github: GitHub | null,
) {
  return async (
    { resHeaders }: FetchCreateContextFnOptions,
    honoCtx: HonoContext,
  ): Promise<Context> => {
    return {
      db: honoCtx.get("db"),
      user: await getSessionUser(auth, honoCtx.req.raw.headers),
      ownerEmail,
      storage,
      github,
      resHeaders,
    };
  };
}
