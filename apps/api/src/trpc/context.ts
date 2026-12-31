import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import type { Context as HonoContext } from "hono";
import type { Context } from "./types.ts";

/**
 * Builds the per-request tRPC context. There is no session yet: auth adds `ctx.user` here.
 *
 * @param opts - The fetch adapter's options, carrying the response headers.
 * @param honoCtx - The Hono context of the request, which holds the database.
 * @returns The per-request context.
 */
export function createContext(
  { resHeaders }: FetchCreateContextFnOptions,
  honoCtx: HonoContext,
): Context {
  return { db: honoCtx.get("db"), resHeaders };
}
