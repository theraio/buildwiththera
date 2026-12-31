import { getConnInfo } from "@hono/node-server/conninfo";
import type { Context as HonoContext } from "hono";

/**
 * Gets the calling client's IP. Behind the web's proxy (and any load balancer), the connection
 * comes from that proxy, so the client is the rightmost `X-Forwarded-For` entry: the one the
 * closest proxy added. Entries to its left can be forged by the client. Without the header (a
 * direct call, e.g. in local dev), it's the connection's address.
 *
 * @param honoCtx - The request's Hono context.
 * @returns The IP, or `"unknown"` when there's no way to tell (e.g. in specs).
 */
export function getClientIp(honoCtx: HonoContext): string {
  const forwardedFor = honoCtx.req.header("x-forwarded-for");
  const forwardedIp = forwardedFor?.split(",").at(-1)?.trim();
  if (forwardedIp) return forwardedIp;

  try {
    return getConnInfo(honoCtx).remote.address ?? "unknown";
  } catch {
    // `app.request()` in specs has no underlying connection.
    return "unknown";
  }
}
