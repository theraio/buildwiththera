import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "../db/client.ts";
import { client } from "../db/schemas/client.ts";
import { lead } from "../db/schemas/lead.ts";
import { createTestDatabase } from "../db/test-database.ts";
import { appRouter } from "../trpc/root-router.ts";
import { createCallerFactory } from "../trpc/trpc.ts";
import type { Context } from "../trpc/types.ts";

const OWNER = {
  id: crypto.randomUUID(),
  email: "owner@example.com",
  name: "Owner",
};

const createCaller = createCallerFactory(appRouter);

let db: Database;
let close: () => Promise<void>;

function callerFor(user: Context["user"]) {
  return createCaller({
    db,
    user,
    ownerEmail: OWNER.email,
    storage: null,
    github: null,
    resHeaders: new Headers(),
  });
}

const owner = () => callerFor(OWNER);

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
  currency: "USD",
  period: "monthly",
  reasoning: "Two shops",
} as const;

async function createLead(
  handle: string,
  values: Partial<typeof lead.$inferInsert> = {},
) {
  const [row] = await db
    .insert(lead)
    .values({ name: handle, instagramHandle: handle, ...values })
    .returning();
  return row;
}

describe("lead.list", () => {
  it("returns the leads newest first, with income as an object or null", async () => {
    const old = await createLead("old", {
      createdAt: new Date("2026-01-01"),
    });
    const fresh = await createLead("fresh", {
      createdAt: new Date("2026-02-01"),
      sells: "Shoes",
      incomeMin: 1000,
      incomeMax: 5000,
      incomeCurrency: "USD",
      incomePeriod: "monthly",
      incomeReasoning: "Two shops",
    });

    const list = await owner().lead.list();

    expect(list.map((row) => row.id)).toEqual([fresh.id, old.id]);
    expect(list[0]).toMatchObject({
      instagramHandle: "fresh",
      sells: "Shoes",
      income,
      status: "new",
      clientId: null,
    });
    expect(list[1].income).toBeNull();
    expect(list[0]).not.toHaveProperty("incomeMin");
    expect(list[0]).not.toHaveProperty("notes");
  });

  it("omits deleted leads", async () => {
    await createLead("gone", { deletedAt: new Date() });
    const kept = await createLead("kept");

    const list = await owner().lead.list();

    expect(list.map((row) => row.id)).toEqual([kept.id]);
  });
});

describe("lead.get", () => {
  it("returns every field with the sources and no workspace", async () => {
    const { id } = await createLead("acme", {
      howWeHelp: "A site",
      notes: "Call Monday",
      sources: [{ label: "IG", url: "https://instagram.com/acme" }],
    });

    const row = await owner().lead.get({ id });

    expect(row).toMatchObject({
      id,
      howWeHelp: "A site",
      notes: "Call Monday",
      sources: [{ label: "IG", url: "https://instagram.com/acme" }],
      income: null,
      client: null,
    });
  });

  it("includes the slug of the workspace it became", async () => {
    const created = await owner().client.create({
      name: "Acme",
      contactEmail: "ana@acme.com",
    });
    const { id } = await createLead("acme", { clientId: created.id });

    const row = await owner().lead.get({ id });

    expect(row.client).toEqual({ slug: created.slug });
    expect(row.clientId).toBe(created.id);
  });

  it("answers NOT_FOUND for an unknown or deleted lead", async () => {
    const { id } = await createLead("gone", { deletedAt: new Date() });

    for (const missing of [crypto.randomUUID(), id]) {
      await expect(owner().lead.get({ id: missing })).rejects.toMatchObject({
        code: "NOT_FOUND",
        message: "leads.notFound",
      });
    }
  });
});

describe("lead.update", () => {
  it("changes only the fields sent", async () => {
    const { id } = await createLead("acme", { notes: "Keep" });

    const statusOnly = await owner().lead.update({ id, status: "contacted" });
    const notesOnly = await owner().lead.update({ id, notes: "Call Monday" });

    expect(statusOnly).toMatchObject({ status: "contacted", notes: "Keep" });
    expect(notesOnly).toMatchObject({
      status: "contacted",
      notes: "Call Monday",
    });
  });

  it("returns the row unchanged for an empty patch", async () => {
    const { id, updatedAt } = await createLead("acme");

    const row = await owner().lead.update({ id });

    expect(row).toMatchObject({ id, status: "new", notes: "" });
    expect(row.updatedAt).toEqual(updatedAt);
  });

  it("leaves the research fields alone", async () => {
    const { id } = await createLead("acme", { sells: "Shoes" });

    await owner().lead.update({ id, status: "lost" });

    const [row] = await db.select().from(lead).where(eq(lead.id, id));
    expect(row.sells).toBe("Shoes");
  });

  it("answers NOT_FOUND for an unknown id, with or without a patch", async () => {
    const id = crypto.randomUUID();

    await expect(
      owner().lead.update({ id, status: "won" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", message: "leads.notFound" });
    await expect(owner().lead.update({ id })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("refuses an invalid status", async () => {
    const { id } = await createLead("acme");

    await expect(
      owner().lead.update({ id, status: "nope" as "won" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("access", () => {
  it("rejects a non-owner with FORBIDDEN and a guest with UNAUTHORIZED", async () => {
    const { id } = await createLead("acme");
    const calls = [
      (caller: ReturnType<typeof callerFor>) => caller.lead.list(),
      (caller: ReturnType<typeof callerFor>) => caller.lead.get({ id }),
      (caller: ReturnType<typeof callerFor>) =>
        caller.lead.update({ id, status: "won" }),
    ];

    for (const call of calls) {
      await expect(
        call(callerFor({ ...OWNER, email: "someone@example.com" })),
      ).rejects.toMatchObject({ code: "FORBIDDEN" });
      await expect(call(callerFor(null))).rejects.toMatchObject({
        code: "UNAUTHORIZED",
      });
    }
  });
});
