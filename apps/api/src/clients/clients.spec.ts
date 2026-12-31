import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "../db/client.ts";
import { client } from "../db/schemas/client.ts";
import { page } from "../db/schemas/page.ts";
import { createTestDatabase } from "../db/test-database.ts";
import { appRouter } from "../trpc/root-router.ts";
import { createCallerFactory } from "../trpc/trpc.ts";
import type { Context } from "../trpc/types.ts";
import { eq } from "drizzle-orm";
import { slugify } from "./utils.ts";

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
const input = { name: "Acme Corp", contactEmail: "Ana@Acme.com" };

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
});
afterAll(() => close());
beforeEach(async () => {
  await db.delete(client);
});

describe("slugify", () => {
  it("lowercases, strips accents and joins words with single hyphens", () => {
    expect(slugify("  Café Müller & Co.! ")).toBe("cafe-muller-co");
  });

  it("falls back when nothing usable is left", () => {
    expect(slugify("¡¿?!")).toBe("client");
  });
});

describe("client.create", () => {
  it("creates the client and exactly 4 template pages, in order", async () => {
    const created = await owner().client.create(input);
    const pages = await owner().page.tree({ clientId: created.id });

    expect(created).toMatchObject({
      name: "Acme Corp",
      slug: "acme-corp",
      contactEmail: "ana@acme.com",
      status: "lead",
    });
    expect(
      pages
        .toSorted((a, b) => a.position - b.position)
        .map(({ kind, position, parentId, shared }) => ({
          kind,
          position,
          parentId,
          shared,
        })),
    ).toEqual(
      ["onboarding", "contract", "analysis", "branding"].map(
        (kind, position) => ({ kind, position, parentId: null, shared: false }),
      ),
    );
    const onboarding = pages.find((row) => row.kind === "onboarding")!;
    expect(
      (await owner().page.get({ id: onboarding.id })).content,
    ).toMatchObject([
      { type: "heading", content: [{ type: "text", text: "Onboarding" }] },
    ]);
  });

  it("suffixes a taken slug with -2, -3, ...", async () => {
    const slugs = [];
    for (let i = 0; i < 3; i++) {
      slugs.push((await owner().client.create(input)).slug);
    }
    const accented = await owner().client.create({
      ...input,
      name: "ACME  corp",
    });

    expect(slugs).toEqual(["acme-corp", "acme-corp-2", "acme-corp-3"]);
    expect(accented.slug).toBe("acme-corp-4");
  });

  it("never gives a client a reserved slug: a client named Tasks becomes tasks-2", async () => {
    const tasks = await owner().client.create({ ...input, name: "Tasks" });
    const added = await owner().client.create({ ...input, name: "New" });

    expect(tasks.slug).toBe("tasks-2");
    expect(added.slug).toBe("new-2");
  });

  it("rejects an invalid email with a contract key", async () => {
    await expect(
      owner().client.create({ ...input, contactEmail: "nope" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("client.list, get, update", () => {
  it("lists clients with openTaskCount 0 and the latest activity", async () => {
    const first = await owner().client.create(input);
    const second = await owner().client.create({ ...input, name: "Beta" });
    const [beta] = await owner().page.tree({ clientId: second.id });
    // Touching the first client's page makes it the most recently active.
    const [alphaPage] = await owner().page.tree({ clientId: first.id });
    await owner().page.update({ id: alphaPage.id, title: "Edited" });

    const list = await owner().client.list();

    expect(beta).toBeDefined();
    expect(list.map((row) => row.slug)).toEqual(["acme-corp", "beta"]);
    expect(list[0].openTaskCount).toBe(0);
    expect(list[0].lastActivity.getTime()).toBeGreaterThan(
      list[0].updatedAt.getTime(),
    );
  });

  it("gets by slug and answers NOT_FOUND for an unknown one", async () => {
    const created = await owner().client.create(input);

    expect(await owner().client.get({ slug: "acme-corp" })).toEqual(created);
    await expect(owner().client.get({ slug: "nobody" })).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: "clients.notFound",
    });
  });

  it("updates only the fields sent and keeps the slug on a rename", async () => {
    const created = await owner().client.create(input);

    const updated = await owner().client.update({
      id: created.id,
      name: "Acme Inc",
      status: "active",
    });

    expect(updated).toMatchObject({
      name: "Acme Inc",
      slug: "acme-corp",
      status: "active",
      contactEmail: "ana@acme.com",
    });
    expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(
      created.updatedAt.getTime(),
    );
  });

  it("rejects an explicit duplicate slug with BAD_REQUEST, but accepts its own", async () => {
    const first = await owner().client.create(input);
    const second = await owner().client.create({ ...input, name: "Beta" });

    await expect(
      owner().client.update({ id: second.id, slug: first.slug }),
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "clients.slugTaken",
    });
    expect(
      await owner().client.update({ id: second.id, slug: "beta" }),
    ).toMatchObject({ slug: "beta" });
  });

  it("rejects an explicit reserved slug with BAD_REQUEST clients.slugReserved", async () => {
    const created = await owner().client.create(input);

    for (const slug of ["tasks", "new"]) {
      await expect(
        owner().client.update({ id: created.id, slug }),
      ).rejects.toMatchObject({
        code: "BAD_REQUEST",
        cause: { issues: [{ message: "clients.slugReserved" }] },
      });
    }
  });

  it("answers NOT_FOUND when updating or deleting an unknown id", async () => {
    const id = crypto.randomUUID();

    await expect(
      owner().client.update({ id, name: "X" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(owner().client.delete({ id })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});

describe("client.delete", () => {
  it("deletes the client's pages with it, and only its own", async () => {
    const doomed = await owner().client.create(input);
    const kept = await owner().client.create({ ...input, name: "Beta" });
    await owner().page.create({ clientId: doomed.id, title: "Notes" });

    await owner().client.delete({ id: doomed.id });

    expect(
      await db.select().from(page).where(eq(page.clientId, doomed.id)),
    ).toEqual([]);
    expect(
      await db.select().from(page).where(eq(page.clientId, kept.id)),
    ).toHaveLength(4);
  });
});

describe("ownerProcedure", () => {
  const procedures = [
    (caller: ReturnType<typeof callerFor>) => caller.client.list(),
    (caller: ReturnType<typeof callerFor>) => caller.client.get({ slug: "a" }),
    (caller: ReturnType<typeof callerFor>) => caller.client.create(input),
    (caller: ReturnType<typeof callerFor>) =>
      caller.client.update({ id: crypto.randomUUID() }),
    (caller: ReturnType<typeof callerFor>) =>
      caller.client.delete({ id: crypto.randomUUID() }),
  ];

  it.each(procedures.map((call, index) => [index, call] as const))(
    "procedure %i rejects a non-owner with FORBIDDEN and a guest with UNAUTHORIZED",
    async (_index, call) => {
      await expect(
        call(callerFor({ ...OWNER, email: "someone@example.com" })),
      ).rejects.toMatchObject({ code: "FORBIDDEN" });
      await expect(call(callerFor(null))).rejects.toMatchObject({
        code: "UNAUTHORIZED",
      });
    },
  );
});
