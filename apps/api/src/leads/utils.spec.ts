import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "../db/client.ts";
import { client } from "../db/schemas/client.ts";
import { lead } from "../db/schemas/lead.ts";
import { createTestDatabase } from "../db/test-database.ts";
import { getLeadHandles, mergeSources, upsertLead } from "./utils.ts";

let db: Database;
let close: () => Promise<void>;

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
});
afterAll(() => close());
beforeEach(async () => {
  await db.delete(lead);
  await db.delete(client);
});

const income = {
  min: 1000,
  max: 5000,
  currency: "usd",
  period: "monthly",
  reasoning: "Two shops",
} as const;
const a = { label: "A", url: "https://a.test" };
const b = { label: "B", url: "https://b.test" };

const getRow = async () => (await db.select().from(lead))[0];

describe("mergeSources", () => {
  it("keeps the existing ones first and drops repeated urls", () => {
    expect(mergeSources([a], [{ label: "Other", url: a.url }, b, b])).toEqual([
      a,
      b,
    ]);
  });
});

describe("upsertLead", () => {
  it("creates the lead as new with empty notes", async () => {
    const result = await upsertLead(db, {
      instagramHandle: "@Acme.Shop ",
      name: "Acme",
      sells: "Shoes",
      income,
      sources: [a, a],
    });

    expect(result).toMatchObject({
      instagramHandle: "acme.shop",
      status: "new",
      created: true,
    });
    expect(await getRow()).toMatchObject({
      name: "Acme",
      sells: "Shoes",
      status: "new",
      notes: "",
      clientId: null,
      incomeMin: 1000,
      incomeMax: 5000,
      incomeCurrency: "USD",
      incomePeriod: "monthly",
      incomeReasoning: "Two shops",
      sources: [a],
    });
  });

  it("refreshes the same row whatever the case or @, merging sources and leaving status, notes and client alone", async () => {
    const { id } = await upsertLead(db, {
      instagramHandle: "acme.shop",
      name: "Acme",
      sells: "Shoes",
      audience: "Runners",
      income,
      sources: [a],
    });
    const [owned] = await db
      .insert(client)
      .values({ name: "C", slug: "c", contactEmail: "c@c.com" })
      .returning();
    await db
      .update(lead)
      .set({ status: "meeting", notes: "Call Monday", clientId: owned.id })
      .where(eq(lead.id, id));

    const result = await upsertLead(db, {
      instagramHandle: "@ACME.shop",
      name: "Acme Inc",
      sells: "Boots",
      sources: [{ label: "Dup", url: a.url }, b],
    });

    expect(result).toEqual({
      id,
      instagramHandle: "acme.shop",
      status: "meeting",
      created: false,
    });
    expect(await db.select().from(lead)).toHaveLength(1);
    expect(await getRow()).toMatchObject({
      name: "Acme Inc",
      sells: "Boots",
      // Omitted: kept.
      audience: "Runners",
      incomeMin: 1000,
      incomePeriod: "monthly",
      sources: [a, b],
      status: "meeting",
      notes: "Call Monday",
      clientId: owned.id,
    });
  });

  it("clears a field sent as null, and all of the income together", async () => {
    await upsertLead(db, {
      instagramHandle: "acme",
      name: "Acme",
      sells: "Shoes",
      income,
      sources: [a],
    });

    await upsertLead(db, {
      instagramHandle: "acme",
      name: "Acme",
      sells: null,
      income: null,
    });

    expect(await getRow()).toMatchObject({
      sells: null,
      incomeMin: null,
      incomeMax: null,
      incomeCurrency: null,
      incomePeriod: null,
      incomeReasoning: null,
      sources: [a],
    });
  });

  it("refuses an invalid handle", async () => {
    await expect(
      upsertLead(db, { instagramHandle: "not a handle", name: "Acme" }),
    ).rejects.toThrow("leads.handleInvalid");
  });
});

describe("getLeadHandles", () => {
  it("lists the handle and status of every lead that isn't deleted", async () => {
    await upsertLead(db, { instagramHandle: "one", name: "One" });
    await upsertLead(db, { instagramHandle: "two", name: "Two" });
    await db
      .update(lead)
      .set({ deletedAt: new Date() })
      .where(eq(lead.instagramHandle, "two"));

    expect(await getLeadHandles(db)).toEqual([
      { instagramHandle: "one", status: "new" },
    ]);
  });
});
