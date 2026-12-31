import { hasClientAccess } from "../../access/utils.ts";
import type { Database } from "../../db/client.ts";
import { OTP_SIGN_IN_PATH } from "../constants.ts";
import type { SignInUser } from "../types.ts";
import { isOwnerEmail } from "./owner.ts";

/**
 * Whether a user row may be created, given how the request is signing them in:
 *
 * - the owner: through Google with an email Google verified, never through an emailed code;
 * - anyone else: through the emailed code (it proves they own the address), only with a
 *   `client_access` row.
 *
 * @param db - The Drizzle instance.
 * @param ownerEmail - `OWNER_EMAIL`, lowercased, or `null`.
 * @param newUser - The user being created.
 * @param path - The Better Auth endpoint creating it, or `null` outside a request.
 * @returns `true` when the user may be created.
 */
export async function canCreateUser(
  db: Database,
  ownerEmail: string | null,
  newUser: SignInUser,
  path: string | null,
): Promise<boolean> {
  const email = newUser.email.toLowerCase();
  const byCode = path === OTP_SIGN_IN_PATH;

  if (isOwnerEmail(email, ownerEmail)) {
    return newUser.emailVerified === true && !byCode;
  }
  return (
    byCode &&
    newUser.emailVerified === true &&
    (await hasClientAccess(db, email))
  );
}
