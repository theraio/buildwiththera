import { and, eq, inArray } from "drizzle-orm";
import { isOwnerEmail } from "../auth/utils/owner.ts";
import type { Database } from "../db/client.ts";
import { session, user, verification } from "../db/schemas/auth.ts";
import { client } from "../db/schemas/client.ts";
import { clientAccess } from "../db/schemas/client-access.ts";
import { OTP_IDENTIFIER_PREFIX } from "./constants.ts";
import type { Transaction } from "./types.ts";

/**
 * Whether an email has access to at least one client's portal.
 *
 * @param db - The Drizzle instance.
 * @param email - The email, any case.
 * @returns `true` when a `client_access` row exists for it.
 */
export async function hasClientAccess(
  db: Database,
  email: string,
): Promise<boolean> {
  const [row] = await db
    .select({ id: clientAccess.id })
    .from(clientAccess)
    .where(eq(clientAccess.email, email.toLowerCase()))
    .limit(1);
  return Boolean(row);
}

/**
 * The client a portal visitor may read.
 *
 * @param db - The Drizzle instance.
 * @param slug - The client's slug.
 * @param email - The visitor's email, any case.
 * @returns The client's id, or `null` when the slug doesn't exist or the email has no access to it.
 */
export async function getAccessibleClientId(
  db: Database,
  slug: string,
  email: string,
): Promise<string | null> {
  const [row] = await db
    .select({ clientId: client.id })
    .from(client)
    .innerJoin(clientAccess, eq(clientAccess.clientId, client.id))
    .where(
      and(eq(client.slug, slug), eq(clientAccess.email, email.toLowerCase())),
    );
  return row?.clientId ?? null;
}

/**
 * Cleans up after an email's `client_access` row was deleted: its pending code goes, and so do its
 * sessions. A user with no access left to any client is deleted too (its sessions and accounts
 * cascade), so nothing of a former client stays in `auth.user`; a fresh user is created if they
 * are ever added again. The owner's user is never touched.
 *
 * @param tx - The transaction the row was deleted in.
 * @param email - The removed row's email.
 * @param ownerEmail - `OWNER_EMAIL`, lowercased, or `null`.
 */
export async function endAccess(
  tx: Transaction,
  email: string,
  ownerEmail: string | null,
): Promise<void> {
  await tx
    .delete(verification)
    .where(eq(verification.identifier, `${OTP_IDENTIFIER_PREFIX}${email}`));
  if (isOwnerEmail(email, ownerEmail)) return;

  const [stillListed] = await tx
    .select({ id: clientAccess.id })
    .from(clientAccess)
    .where(eq(clientAccess.email, email))
    .limit(1);
  if (!stillListed) {
    await tx.delete(user).where(eq(user.email, email));
    return;
  }
  await tx
    .delete(session)
    .where(
      inArray(
        session.userId,
        tx.select({ id: user.id }).from(user).where(eq(user.email, email)),
      ),
    );
}
