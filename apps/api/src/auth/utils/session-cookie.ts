import { SESSION_COOKIE_PATTERN } from "../constants.ts";

/**
 * Whether a request carries a Better Auth session cookie. It only checks the cookie is there, not
 * that the session is valid (that takes a database lookup): good enough to pick a body size limit,
 * never to authorize anything.
 *
 * @param headers - The request's headers.
 * @returns `true` when a session cookie is present.
 */
export function hasSessionCookie(headers: Headers): boolean {
  return SESSION_COOKIE_PATTERN.test(headers.get("cookie") ?? "");
}
