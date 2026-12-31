/**
 * Joins a base URL or path and path segments with single slashes, so callers don't have to track
 * which side carries the slash.
 *
 * @param base - A URL (`http://api:3001/`) or path (`/api/auth`); trailing slashes are dropped.
 * @param segments - Path segments (`/trpc`, `health.ping`, `*`); surrounding slashes are dropped
 *   and empty ones skipped.
 * @returns The joined URL or path, e.g. `http://api:3001/trpc/health.ping`.
 */
export function joinPath(base: string, ...segments: string[]): string {
  const parts = segments
    .map((segment) => segment.replace(/^\/+|\/+$/g, ""))
    .filter(Boolean);

  return [base.replace(/\/+$/, ""), ...parts].join("/");
}
