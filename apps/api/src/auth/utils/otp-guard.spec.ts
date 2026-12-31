import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "../../db/client.ts";
import { client } from "../../db/schemas/client.ts";
import { clientAccess } from "../../db/schemas/client-access.ts";
import { otpSend } from "../../db/schemas/otp-send.ts";
import { createTestDatabase } from "../../db/test-database.ts";
import { DAY_MS, HOUR_MS } from "../constants.ts";
import { createOtpGuard } from "./otp-guard.ts";

const OWNER = "owner@example.com";
let db: Database;
let close: () => Promise<void>;
let time: number;

const guard = () => createOtpGuard(db, OWNER, () => time);

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
});
afterAll(() => close());
beforeEach(async () => {
  time = Date.parse("2026-06-01T12:00:00Z");
  await db.delete(client);
  await db.delete(otpSend);
  const [acme] = await db
    .insert(client)
    .values({ name: "Acme", slug: "acme", contactEmail: "a@acme.com" })
    .returning({ id: client.id });
  await db
    .insert(clientAccess)
    .values({ clientId: acme.id, email: "ana@acme.com" });
});

describe("OTP guard sends", () => {
  it("sends only to listed emails, never the owner's, and records nothing for the rest", async () => {
    expect(await guard().canSend("Ana@Acme.com")).toBe(true);
    expect(await guard().canSend("stranger@example.com")).toBe(false);
    expect(await guard().canSend(OWNER)).toBe(false);

    expect(await db.select({ email: otpSend.email }).from(otpSend)).toEqual([
      { email: "ana@acme.com" },
    ]);
  });

  it("allows 5 sends an hour, then 5 more later in the day, then no more that day", async () => {
    const sends = async () => {
      const results = [];
      for (let i = 0; i < 6; i++)
        results.push(await guard().canSend("ana@acme.com"));
      return results;
    };

    expect(await sends()).toEqual([true, true, true, true, true, false]);

    time += HOUR_MS + 1;
    expect(await sends()).toEqual([true, true, true, true, true, false]);

    // 10 sends in under 24 hours: the day's budget is spent even though the hour's is fresh.
    time += HOUR_MS + 1;
    expect(await guard().canSend("ana@acme.com")).toBe(false);

    time += DAY_MS;
    expect(await guard().canSend("ana@acme.com")).toBe(true);
  });

  it("keeps each email's budget apart", async () => {
    for (let i = 0; i < 5; i++) await guard().canSend("ana@acme.com");
    const [acme] = await db.select({ id: client.id }).from(client);
    await db
      .insert(clientAccess)
      .values({ clientId: acme.id, email: "bob@acme.com" });

    expect(await guard().canSend("ana@acme.com")).toBe(false);
    expect(await guard().canSend("bob@acme.com")).toBe(true);
  });

  it("drops the rows older than a day as it goes", async () => {
    await guard().canSend("ana@acme.com");
    time += DAY_MS + 1;

    await guard().canSend("ana@acme.com");

    expect(await db.select().from(otpSend)).toHaveLength(1);
  });

  it("settles concurrent sends for one email, never over the hour's budget", async () => {
    // Twelve requests at once: they queue on the email's lock and each finishes. A lock wait that
    // another request on the same connection could never release would hang here.
    const results = await Promise.all(
      Array.from({ length: 12 }, () => guard().canSend("ana@acme.com")),
    );

    expect(results.filter(Boolean)).toHaveLength(5);
    expect(await db.select().from(otpSend)).toHaveLength(5);
  });

  it("settles concurrent sends for different emails, and eligibility checks beside them", async () => {
    const [acme] = await db.select({ id: client.id }).from(client);
    await db
      .insert(clientAccess)
      .values({ clientId: acme.id, email: "bob@acme.com" });

    const results = await Promise.all([
      ...Array.from({ length: 6 }, () => guard().canSend("ana@acme.com")),
      ...Array.from({ length: 6 }, () => guard().canSend("bob@acme.com")),
      guard().isEligible("ana@acme.com"),
      guard().canSend("stranger@example.com"),
    ]);

    expect(results.slice(0, 6).filter(Boolean)).toHaveLength(5);
    expect(results.slice(6, 12).filter(Boolean)).toHaveLength(5);
    expect(results[12]).toBe(true);
    expect(results[13]).toBe(false);
  });
});
