import { and, eq, gte, lt, sql } from "drizzle-orm";
import { hasClientAccess } from "../../access/utils.ts";
import type { Database } from "../../db/client.ts";
import { otpSend } from "../../db/schemas/otp-send.ts";
import { DAY_MS, HOUR_MS, OTP_BUDGET } from "../constants.ts";
import { isOwnerEmail } from "./owner.ts";

/**
 * Decides whether a sign-in code may be created and sent to an email, and whether a code may be
 * tried for it.
 *
 * A code goes out only when the email (lowercased) is not the owner's and has a `client_access`
 * row. The owner is excluded on purpose: a code for `OWNER_EMAIL` would let anyone who gets it
 * sign in as the owner, since an OTP session is just a session for that user.
 *
 * Sends are budgeted per email (`OTP_BUDGET`) in `app.otp_send`, so the limit survives restarts
 * and holds across API instances. Failed attempts are not budgeted per email: that would let
 * anyone lock a client out. Each code allows 3 attempts, and a new one costs a send.
 * Every check says only yes or no: the callers answer the same either way.
 *
 * @param db - The Drizzle instance.
 * @param ownerEmail - `OWNER_EMAIL`, lowercased, or `null`.
 * @param now - The clock, replaceable in specs.
 * @returns `isEligible` (no side effects) and `canSend` (also records the send).
 */
export function createOtpGuard(
  db: Database,
  ownerEmail: string | null,
  now: () => number = Date.now,
) {
  async function isEligible(email: string): Promise<boolean> {
    return (
      !isOwnerEmail(email, ownerEmail) && (await hasClientAccess(db, email))
    );
  }

  async function countSince(
    tx: Pick<Database, "select">,
    email: string,
    since: number,
  ): Promise<number> {
    const rows = await tx
      .select({ id: otpSend.id })
      .from(otpSend)
      .where(
        and(eq(otpSend.email, email), gte(otpSend.createdAt, new Date(since))),
      );
    return rows.length;
  }

  return {
    isEligible,

    /** Whether a code may be sent now; if so, counts it. */
    async canSend(email: string): Promise<boolean> {
      const address = email.toLowerCase();
      // Only listed emails are counted, so strangers can't fill the table.
      if (!(await isEligible(address))) return false;

      return db.transaction(async (tx) => {
        // Two requests for one email can't both read "4 sends" and both go ahead.
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtext(${address}))`,
        );
        const time = now();
        await tx
          .delete(otpSend)
          .where(
            and(
              eq(otpSend.email, address),
              lt(otpSend.createdAt, new Date(time - DAY_MS)),
            ),
          );
        if (
          (await countSince(tx, address, time - HOUR_MS)) >=
            OTP_BUDGET.sendsPerHour ||
          (await countSince(tx, address, time - DAY_MS)) >=
            OTP_BUDGET.sendsPerDay
        ) {
          return false;
        }
        await tx
          .insert(otpSend)
          .values({ email: address, createdAt: new Date(time) });
        return true;
      });
    },
  };
}
