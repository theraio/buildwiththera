import { COMMON_ERRORS } from "@thera/contracts/common";
import type { MiddlewareHandler } from "hono";
import type { RateLimiter } from "./types.ts";
import { getClientIp } from "./utils.ts";

/**
 * Builds a Hono middleware that counts each request against a per-IP limit and answers `429` with
 * `Retry-After` once it's exceeded. Mounted ahead of the tRPC handler, it runs before the session
 * lookup and any procedure, so floods are cut off as cheaply as possible. A tRPC batch counts once.
 *
 * @param rateLimiter - The limiter shared by every request.
 * @param bucket - What is being limited, so limits don't share counters.
 * @param limit - Requests allowed per window.
 * @returns The middleware.
 */
export function createRateLimitMiddleware(
  rateLimiter: RateLimiter,
  bucket: string,
  limit: number,
): MiddlewareHandler {
  return async (ctx, next) => {
    const { allowed, retryAfterSeconds } = rateLimiter.consume(
      `${bucket}:${getClientIp(ctx)}`,
      limit,
    );
    if (!allowed) {
      ctx.header("Retry-After", String(retryAfterSeconds));
      return ctx.json({ error: COMMON_ERRORS.tooManyRequests }, 429);
    }
    await next();
  };
}
