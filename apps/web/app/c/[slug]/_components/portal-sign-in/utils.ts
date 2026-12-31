import { MESSAGES } from "./constants";

type AuthError = { status?: number; code?: string } | null | undefined;

/**
 * Turns a failed "sign in with code" call into text for the visitor. A wrong, expired or used-up
 * code and an email with no access all get the same answer from the API, so they get the same text.
 *
 * @param error - The error Better Auth's client returned.
 * @returns What to show.
 */
export function getSignInErrorMessage(error: AuthError): string {
  if (error?.status === 429) return MESSAGES.tooManyRequests;
  if (error?.code === "INVALID_OTP") return MESSAGES.codeWrong;
  return MESSAGES.signInFailed;
}

/**
 * Turns a failed "send a code" call into text. A success never says whether the email has access,
 * so the only failures are the rate limit and a transport problem.
 *
 * @param error - The error Better Auth's client returned.
 * @returns What to show.
 */
export function getSendErrorMessage(error: AuthError): string {
  return error?.status === 429 ? MESSAGES.tooManyRequests : MESSAGES.sendFailed;
}
