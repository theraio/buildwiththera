import { eq } from "drizzle-orm";
import type { Database } from "../db/client.ts";
import { clientAccess } from "../db/schemas/client-access.ts";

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
