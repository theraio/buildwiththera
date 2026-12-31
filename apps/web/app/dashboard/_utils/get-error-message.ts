import { COMMON_ERRORS } from "@thera/contracts/common";
import type { ZodError } from "zod";
import { ERROR_MESSAGES } from "../_constants/error-messages";

/**
 * Turns an API error's message (a contract i18n key) into text to show.
 *
 * @param key - The error's `message`.
 * @returns The readable text, or the generic one for an unknown key.
 */
export function getErrorMessage(key: string | undefined): string {
  return (key && ERROR_MESSAGES[key]) || ERROR_MESSAGES[COMMON_ERRORS.internal];
}

/**
 * Groups a failed contract schema's issues by field, as readable text.
 *
 * @param error - The error `safeParse` returned.
 * @returns Each failing field's name mapped to its first message.
 */
export function getFieldMessages(error: ZodError): Record<string, string> {
  const messages: Record<string, string> = {};

  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "");
    messages[field] ??= getErrorMessage(issue.message);
  }

  return messages;
}
