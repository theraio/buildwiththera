import { DrizzleQueryError } from "drizzle-orm";
import type { ZodError } from "zod";
import type { FieldErrors } from "./types.ts";

/**
 * Groups a zod error's messages by the field they belong to. The messages are contract i18n keys,
 * so the web can translate them as-is.
 *
 * @param error - The error zod threw while parsing a procedure's input.
 * @returns Each failing field's dot-separated path, mapped to its messages.
 */
export function getFieldErrors(error: ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};

  for (const issue of error.issues) {
    const field = issue.path.join(".");
    (fieldErrors[field] ??= []).push(issue.message);
  }

  return fieldErrors;
}

/**
 * Gets what to log for an unexpected error. A failed database query's message lists every
 * parameter it was sent, so for one of those only the SQL and the database's reason are kept,
 * never the values.
 *
 * @param error - The error a procedure threw.
 * @returns The error itself, or for a failed query a description without its parameters.
 */
export function getLoggableError(error: unknown): unknown {
  for (let cause = error; cause instanceof Error; cause = cause.cause) {
    if (cause instanceof DrizzleQueryError) {
      // The database's own message (e.g. which constraint failed) carries no values; its `detail`
      // can, so it's left out.
      const reason =
        cause.cause instanceof Error ? cause.cause.message : "unknown reason";
      return `Failed query: ${cause.query} (${reason})`;
    }
  }
  return error;
}
