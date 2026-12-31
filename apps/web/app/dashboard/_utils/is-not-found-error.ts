import { TRPCClientError } from "@trpc/client";

/**
 * Whether an API call failed because what the URL names isn't there: a missing record, or an id
 * or slug that isn't even valid.
 *
 * @param error - What the call threw.
 * @returns `true` for `NOT_FOUND` and `BAD_REQUEST` tRPC errors.
 */
export function isNotFoundError(error: unknown): boolean {
  return (
    error instanceof TRPCClientError &&
    (error.data?.code === "NOT_FOUND" || error.data?.code === "BAD_REQUEST")
  );
}

/**
 * Whether an API call failed because the session is missing or isn't the owner's.
 *
 * @param error - What the call threw.
 * @returns `true` for `UNAUTHORIZED` and `FORBIDDEN` tRPC errors.
 */
export function isUnauthorizedError(error: unknown): boolean {
  return (
    error instanceof TRPCClientError &&
    (error.data?.code === "UNAUTHORIZED" || error.data?.code === "FORBIDDEN")
  );
}
