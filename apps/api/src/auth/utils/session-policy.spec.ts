import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "../../db/client.ts";
import { client } from "../../db/schemas/client.ts";
import { clientAccess } from "../../db/schemas/client-access.ts";
import { createTestDatabase } from "../../db/test-database.ts";
import { GOOGLE_CALLBACK_PATH, OTP_SIGN_IN_PATH } from "../constants.ts";
import { canCreateSession } from "./session-policy.ts";

const OWNER = "owner@example.com";
let db: Database;
let close: () => Promise<void>;

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
});
afterAll(() => close());
beforeEach(async () => {
  await db.delete(client);
  const [acme] = await db
    .insert(client)
    .values({ name: "Acme", slug: "acme", contactEmail: "a@acme.com" })
    .returning({ id: client.id });
  await db
    .insert(clientAccess)
    .values({ clientId: acme.id, email: "ana@acme.com" });
});

const can = (
  email: string,
  path: string | null,
  emailVerified = true,
  ownerEmail: string | null = OWNER,
) => canCreateSession(db, ownerEmail, { email, emailVerified }, path);

describe("canCreateSession", () => {
  it("lets the owner in only through Google's callback, with a verified email", async () => {
    expect(await can(OWNER, GOOGLE_CALLBACK_PATH)).toBe(true);
    expect(await can("Owner@Example.com", GOOGLE_CALLBACK_PATH)).toBe(true);
    expect(await can(OWNER, GOOGLE_CALLBACK_PATH, false)).toBe(false);
  });

  it("never gives the owner a session through a code, another route or outside a request", async () => {
    expect(await can(OWNER, OTP_SIGN_IN_PATH)).toBe(false);
    expect(await can(OWNER, "/sign-in/social")).toBe(false);
    expect(await can(OWNER, null)).toBe(false);
  });

  it("lets a listed client in only through the code", async () => {
    expect(await can("ana@acme.com", OTP_SIGN_IN_PATH)).toBe(true);
    expect(await can("Ana@Acme.com", OTP_SIGN_IN_PATH)).toBe(true);
  });

  it("closes Google and every other route to a client", async () => {
    expect(await can("ana@acme.com", GOOGLE_CALLBACK_PATH)).toBe(false);
    expect(await can("ana@acme.com", "/sign-in/social")).toBe(false);
    expect(await can("ana@acme.com", null)).toBe(false);
  });

  it("refuses an email that has no access, or lost it", async () => {
    expect(await can("stranger@example.com", OTP_SIGN_IN_PATH)).toBe(false);
    expect(await can("stranger@example.com", GOOGLE_CALLBACK_PATH)).toBe(false);
    await db.delete(clientAccess);
    expect(await can("ana@acme.com", OTP_SIGN_IN_PATH)).toBe(false);
  });

  it("refuses everyone Google sends when no owner is configured", async () => {
    expect(await can(OWNER, GOOGLE_CALLBACK_PATH, true, null)).toBe(false);
  });
});
