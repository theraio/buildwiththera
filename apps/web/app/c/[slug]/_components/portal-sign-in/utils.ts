import { OTP_INVALID_CODE } from "@thera/contracts/auth";
import { getErrorMessage } from "~/utils/error-message";
import {
  CODE_EXPIRY_TEXT,
  SIGN_IN_ERRORS,
  SIGN_IN_MESSAGES,
} from "./constants";
import type { AuthError } from "./types";

/**
 * Picks the error key for a failed "sign in with code" call. A wrong, expired or used-up code and
 * an email with no access all get the same answer from the API, so they get the same key.
 *
 * @param error - The error Better Auth's client returned.
 * @returns The key to hand to `getSignInMessage`.
 */
export function getSignInErrorKey(error: AuthError): string {
  if (error?.status === 429) return SIGN_IN_ERRORS.tooManyRequests;
  if (error?.code === OTP_INVALID_CODE) return SIGN_IN_ERRORS.codeWrong;
  return SIGN_IN_ERRORS.signInFailed;
}

/**
 * Picks the error key for a failed "send a code" call. A success never says whether the email has
 * access, so the only failures are the rate limit and a transport problem.
 *
 * @param error - The error Better Auth's client returned.
 * @returns The key to hand to `getSignInMessage`.
 */
export function getSendErrorKey(error: AuthError): string {
  return error?.status === 429
    ? SIGN_IN_ERRORS.tooManyRequests
    : SIGN_IN_ERRORS.sendFailed;
}

/**
 * Turns an error key (this sign-in's own, or a contract's) into the text shown under a field.
 *
 * @param key - The error's message.
 * @returns The readable text.
 */
export function getSignInMessage(key: string): string {
  return SIGN_IN_MESSAGES[key] ?? getErrorMessage(key);
}

/**
 * Words the status after a code was requested; it reads the same whether or not the email has
 * access, so it never tells which.
 *
 * @param email - The address the code was requested for.
 * @returns The first-request text.
 */
export function getSentMessage(email: string): string {
  return `If ${email} has access, we sent a code. ${CODE_EXPIRY_TEXT}`;
}

/**
 * Words the status after another code was requested, with the same guarantee as `getSentMessage`.
 *
 * @param email - The address the code was requested for.
 * @returns The new-code text.
 */
export function getResentMessage(email: string): string {
  return `If ${email} has access, we sent a new code. ${CODE_EXPIRY_TEXT}`;
}
