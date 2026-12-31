import type { Auth, PublicUser } from "../types.ts";

/**
 * Reads the Better Auth session from a request's cookie.
 *
 * @param auth - The Better Auth instance.
 * @param headers - The request's headers.
 * @returns The signed-in user, or `null` for a missing, expired or revoked session or a deleted user.
 */
export async function getSessionUser(
  auth: Auth,
  headers: Headers,
): Promise<PublicUser | null> {
  const session = await auth.api.getSession({ headers });

  return session
    ? {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
      }
    : null;
}
