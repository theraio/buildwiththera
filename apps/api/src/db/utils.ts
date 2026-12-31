import { DrizzleQueryError } from "drizzle-orm";
import { UNIQUE_VIOLATION_CODE } from "./constants.ts";

/**
 * Whether a query failed because it broke a unique constraint or index.
 *
 * @param error - What the query threw.
 * @returns `true` for a unique violation, `false` for anything else.
 */
export function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof DrizzleQueryError &&
    (error.cause as { code?: unknown } | undefined)?.code ===
      UNIQUE_VIOLATION_CODE
  );
}
