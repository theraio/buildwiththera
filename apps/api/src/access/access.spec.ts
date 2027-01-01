import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "../db/client.ts";
import { session, user, verification } from "../db/schemas/auth.ts";
import { client } from "../db/schemas/client.ts";
import { clientAccess } from "../db/schemas/client-access.ts";
import { createTestDatabase } from "../db/test-database.ts";
import { appRouter } from "../trpc/root-router.ts";
import { createCallerFactory } from "../trpc/trpc.ts";
import type { Context } from "../trpc/types.ts";

const OWNER = { id: "u1", email: "owner@example.com", name: "Owner" };
const CLIENT_USER = { id: "u2", email: "ana@acme.com", name: "Ana" };
const createCaller = createCallerFactory(appRouter);

let db: Database;
let close: () => Promise<void>;
let clientId: string;

function callerFor(current: Context["user"]) {
  return createCaller({
    db,
    user: current,
    ownerEmail: OWNER.email,
    storage: null,
    github: null,
    resHeaders: new Headers(),
  });
}
const owner = () => callerFor(OWNER);

async function createUserWithSession(email: string) {
  const [row] = await db
    .insert(user)
    .values({ email, name: "Someone", emailVerified: true })
    .returning({ id: user.id });
  await db.insert(session).values({
    userId: row.id,
    token: `token-${email}`,
    expiresAt: new Date(Date.now() + 60_000),
  });
  return row.id;
}

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
});
afterAll(() => close());
beforeEach(async () => {
  await db.delete(client);
  await db.delete(user);
  await db.delete(verification);
  [{ id: clientId }] = await db
    .insert(client)
    .values({ name: "Acme", slug: "acme", contactEmail: "a@acme.com" })
    .returning({ id: client.id });
});

describe("access.add and list", () => {
  it("stores the email lowercased and lists it", async () => {
    const created = await owner().access.add({
      clientId,
      email: "  Ana@ACME.com ",
    });

    expect(created.email).toBe("ana@acme.com");
    expect(await owner().access.list({ clientId })).toEqual([created]);
  });

  it("rejects a duplicate, in any case", async () => {
    await owner().access.add({ clientId, email: "ana@acme.com" });

    await expect(
      owner().access.add({ clientId, email: "ANA@acme.com" }),
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "access.emailTaken",
    });
  });

  it("refuses the owner's email, in any case, so no code can ever be sent for it", async () => {
    await expect(
      owner().access.add({ clientId, email: "Owner@Example.com" }),
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "access.emailReserved",
    });
    expect(await db.select().from(clientAccess)).toEqual([]);
  });

  it("rejects a malformed email and an unknown client", async () => {
    await expect(
      owner().access.add({ clientId, email: "nope" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(
      owner().access.add({
        clientId: crypto.randomUUID(),
        email: "a@b.com",
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("allows the same email on two clients", async () => {
    const [other] = await db
      .insert(client)
      .values({ name: "Beta", slug: "beta", contactEmail: "b@beta.com" })
      .returning({ id: client.id });

    await owner().access.add({ clientId, email: "ana@acme.com" });
    await owner().access.add({ clientId: other.id, email: "ana@acme.com" });

    expect(await db.select().from(clientAccess)).toHaveLength(2);
  });
});

describe("access.remove", () => {
  it("deletes the row, the user's sessions and the user, and drops a pending code", async () => {
    const created = await owner().access.add({
      clientId,
      email: "ana@acme.com",
    });
    await createUserWithSession("ana@acme.com");
    await db.insert(verification).values({
      identifier: "sign-in-otp-ana@acme.com",
      value: "hash:0",
      expiresAt: new Date(Date.now() + 60_000),
    });

    await owner().access.remove({ id: created.id });

    expect(await db.select().from(clientAccess)).toEqual([]);
    expect(await db.select().from(session)).toEqual([]);
    expect(await db.select().from(user)).toEqual([]);
    expect(await db.select().from(verification)).toEqual([]);
  });

  it("ends the sessions but keeps the user when the email still has access to another client", async () => {
    const [other] = await db
      .insert(client)
      .values({ name: "Beta", slug: "beta", contactEmail: "b@beta.com" })
      .returning({ id: client.id });
    const created = await owner().access.add({
      clientId,
      email: "ana@acme.com",
    });
    await owner().access.add({ clientId: other.id, email: "ana@acme.com" });
    await createUserWithSession("ana@acme.com");

    await owner().access.remove({ id: created.id });

    expect(await db.select().from(session)).toEqual([]);
    expect(await db.select().from(user)).toHaveLength(1);
    expect(await db.select().from(clientAccess)).toHaveLength(1);
  });

  it("leaves other users' sessions alone", async () => {
    const created = await owner().access.add({
      clientId,
      email: "ana@acme.com",
    });
    await createUserWithSession("ana@acme.com");
    await createUserWithSession("bob@acme.com");

    await owner().access.remove({ id: created.id });

    expect(await db.select({ email: user.email }).from(user)).toEqual([
      { email: "bob@acme.com" },
    ]);
    expect(await db.select().from(session)).toHaveLength(1);
  });

  it("never deletes the owner's user, even if a row for their email exists", async () => {
    const [row] = await db
      .insert(clientAccess)
      .values({ clientId, email: OWNER.email })
      .returning({ id: clientAccess.id });
    await createUserWithSession(OWNER.email);

    await owner().access.remove({ id: row.id });

    expect(await db.select().from(user)).toHaveLength(1);
    expect(await db.select().from(session)).toHaveLength(1);
  });

  it("answers NOT_FOUND for an unknown id", async () => {
    await expect(
      owner().access.remove({ id: crypto.randomUUID() }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("access authorization", () => {
  it("rejects a guest with UNAUTHORIZED and a client with FORBIDDEN", async () => {
    await owner().access.add({ clientId, email: CLIENT_USER.email });
    const calls = (caller: ReturnType<typeof callerFor>) => [
      caller.access.list({ clientId }),
      caller.access.add({ clientId, email: "x@y.com" }),
      caller.access.remove({ id: crypto.randomUUID() }),
    ];

    for (const call of calls(callerFor(null))) {
      await expect(call).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    }
    for (const call of calls(callerFor(CLIENT_USER))) {
      await expect(call).rejects.toMatchObject({ code: "FORBIDDEN" });
    }
  });
});
