import { RATE_LIMIT_WINDOW_MS } from "./constants.ts";
import type { RateLimiter } from "./types.ts";

/**
 * Creates an in-memory, fixed-window rate limiter. State lives in this process, so with more than
 * one API instance each counts separately: move it to a shared store (e.g. Redis) before scaling out.
 *
 * @param windowMs - The window length.
 * @param now - The clock, replaceable in tests.
 * @returns The limiter.
 */
export function createRateLimiter(
  windowMs: number = RATE_LIMIT_WINDOW_MS,
  now: () => number = Date.now,
): RateLimiter {
  const windows = new Map<string, { count: number; resetAt: number }>();
  let nextSweepAt = now() + windowMs;

  return {
    consume(key, limit) {
      const time = now();

      // Drop expired windows once per window, so memory stays bounded by recent clients.
      if (time >= nextSweepAt) {
        for (const [windowKey, window] of windows) {
          if (window.resetAt <= time) windows.delete(windowKey);
        }
        nextSweepAt = time + windowMs;
      }

      let window = windows.get(key);
      if (!window || window.resetAt <= time) {
        window = { count: 0, resetAt: time + windowMs };
        windows.set(key, window);
      }
      window.count += 1;

      return {
        allowed: window.count <= limit,
        retryAfterSeconds: Math.ceil((window.resetAt - time) / 1000),
      };
    },
  };
}
