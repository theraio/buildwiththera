import { COMMON_ERRORS } from "@thera/contracts/common";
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
