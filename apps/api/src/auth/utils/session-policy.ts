import { hasClientAccess } from "../../access/utils.ts";
import type { Database } from "../../db/client.ts";
import { GOOGLE_CALLBACK_PATH, OTP_SIGN_IN_PATH } from "../constants.ts";
import { isOwnerEmail } from "./owner.ts";

/**
 * Whether a session may be created for a user, given how the request is signing them in. A
 * session is the credential, so this is the last check, after the ones on user creation:
 *
 * - the owner (`OWNER_EMAIL`): only through Google's callback, with an email Google verified;
 * - anyone else: only through the emailed code, and only while the email still has a
 *   `client_access` row (so a removed client can't get a session back from an old user row).
 *
 * Every other way (Google for a client, a code for the owner, a call outside any request) is refused.
 *
 * @param db - The Drizzle instance.
 * @param ownerEmail - `OWNER_EMAIL`, lowercased, or `null`.
 * @param user - The user the session is for.
 * @param path - The Better Auth endpoint creating it, or `null` outside a request.
 * @returns `true` when the session may be created.
 */
export async function canCreateSession(
  db: Database,
  ownerEmail: string | null,
  user: { email: string; emailVerified: boolean },
  path: string | null,
): Promise<boolean> {
  const email = user.email.toLowerCase();

  if (isOwnerEmail(email, ownerEmail)) {
    return user.emailVerified === true && path === GOOGLE_CALLBACK_PATH;
  }
  return path === OTP_SIGN_IN_PATH && (await hasClientAccess(db, email));
}
