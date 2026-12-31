import { TRPCClientError } from "@trpc/client";
import { createServerClient } from "~/widgets/trpc";

/** The owner's account, as the API's `me.get` returns it. */
export type SessionUser = { id: string; email: string; name: string };

/**
 * Gets the owner signed in on the current request, by calling the API's `me.get` with the
 * request's session cookie. Server-only.
 *
 * @returns The user, or `null` when there's no session or it isn't the owner's.
 * @throws Any other API error (e.g. the API is unreachable), so it isn't mistaken for "signed out".
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const trpc = await createServerClient();

  try {
    return (await trpc.me.get.query()).user;
  } catch (error) {
    if (
      error instanceof TRPCClientError &&
      (error.data?.code === "UNAUTHORIZED" || error.data?.code === "FORBIDDEN")
    ) {
      return null;
    }
    throw error;
  }
}
