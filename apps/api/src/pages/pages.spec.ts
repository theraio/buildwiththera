import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "../db/client.ts";
import { client } from "../db/schemas/client.ts";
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
  await db.delete(client);
});

async function setup() {
  const created = await owner().client.create({
    name: "Acme",
    contactEmail: "ana@acme.com",
  });
  const tree = await owner().page.tree({ clientId: created.id });
  const byKind = (kind: string) => tree.find((row) => row.kind === kind)!;
  return { clientId: created.id, byKind };
}

/** The ids of a parent's children, in position order, checking positions are exactly 0..n-1. */
async function getChildren(clientId: string, parentId: string | null) {
  const siblings = (await owner().page.tree({ clientId }))
    .filter((row) => row.parentId === parentId)
    .toSorted((a, b) => a.position - b.position);
  expect(siblings.map((row) => row.position)).toEqual(
    siblings.map((_, index) => index),
  );
  return siblings.map((row) => row.id);
}

describe("page.create", () => {
  it("appends custom pages last among their siblings", async () => {
    const { clientId, byKind } = await setup();

    const top = await owner().page.create({ clientId, title: "Notes" });
    const child = await owner().page.create({
      clientId,
      parentId: top.id,
      title: "Child",
    });
    const second = await owner().page.create({
      clientId,
      parentId: top.id,
      title: "Second",
    });

    expect(top).toMatchObject({ kind: "custom", position: 4, parentId: null });
    expect(child).toMatchObject({ position: 0, parentId: top.id });
    expect(second.position).toBe(1);
    expect(byKind("branding").position).toBe(3);
  });

  it("answers NOT_FOUND for an unknown client or parent, BAD_REQUEST across clients", async () => {
    const { clientId } = await setup();
    const other = await owner().client.create({
      name: "Beta",
      contactEmail: "b@beta.com",
    });
    const [foreign] = await owner().page.tree({ clientId: other.id });

    await expect(
      owner().page.create({ clientId: crypto.randomUUID(), title: "X" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      owner().page.create({
        clientId,
        parentId: crypto.randomUUID(),
        title: "X",
      }),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: "pages.parentNotFound",
    });
    await expect(
      owner().page.create({ clientId, parentId: foreign.id, title: "X" }),
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "pages.differentClient",
    });
  });
});

describe("page.get and page.update", () => {
  it("saves title, icon and content and bumps updatedAt", async () => {
    const { byKind } = await setup();
    const before = byKind("contract");
    const content = [{ type: "paragraph", content: "Hello" }];

    const updated = await owner().page.update({
      id: before.id,
      title: "Contract v2",
      icon: "📄",
      content,
    });

    expect(updated).toMatchObject({ title: "Contract v2", icon: "📄" });
    expect(updated.updatedAt.getTime()).toBeGreaterThan(
      before.updatedAt.getTime(),
    );
    expect(await owner().page.get({ id: before.id })).toMatchObject({
      content,
    });
    expect(
      (await owner().page.update({ id: before.id, icon: null })).icon,
    ).toBeNull();
  });

  it("answers NOT_FOUND for an unknown id", async () => {
    const id = crypto.randomUUID();

    await expect(owner().page.get({ id })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(owner().page.update({ id, title: "X" })).rejects.toMatchObject(
      { code: "NOT_FOUND" },
    );
  });

  it("rejects content that isn't a list or is over the 1 MB cap", async () => {
    const { byKind } = await setup();
    const id = byKind("contract").id;

    await expect(
      owner().page.update({ id, content: {} as never }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(
      owner().page.update({ id, content: ["x".repeat(1024 * 1024)] }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(
      owner().page.update({ id, content: ["x".repeat(1000 * 1000)] }),
    ).resolves.toBeDefined();
  });
});

describe("page.update content Postgres can't store", () => {
  it("answers BAD_REQUEST, not a server error, for NUL, lone surrogates and deep nesting", async () => {
    const { byKind } = await setup();
    const id = byKind("contract").id;
    let deep: unknown[] = [];
    for (let level = 0; level < 100_000; level++) deep = [deep];

    for (const content of [["a\u0000b"], ["a\uD83Db"], deep]) {
      await expect(owner().page.update({ id, content })).rejects.toMatchObject({
        code: "BAD_REQUEST",
      });
    }
  });
});

describe("page.move", () => {
  it("reorders siblings densely, clamping a too-large position", async () => {
    const { clientId, byKind } = await setup();
    const [onboarding, contract, analysis, branding] = [
      "onboarding",
      "contract",
      "analysis",
      "branding",
    ].map((kind) => byKind(kind).id);

    await owner().page.move({ id: branding, parentId: null, position: 0 });
    expect(await getChildren(clientId, null)).toEqual([
      branding,
      onboarding,
      contract,
      analysis,
    ]);

    await owner().page.move({ id: branding, parentId: null, position: 99 });
    expect(await getChildren(clientId, null)).toEqual([
      onboarding,
      contract,
      analysis,
      branding,
    ]);

    await owner().page.move({ id: contract, parentId: null, position: 2 });
    expect(await getChildren(clientId, null)).toEqual([
      onboarding,
      analysis,
      contract,
      branding,
    ]);
  });

  it("closes the gap in the old parent and slots into the new one", async () => {
    const { clientId, byKind } = await setup();
    const [onboarding, contract, analysis, branding] = [
      "onboarding",
      "contract",
      "analysis",
      "branding",
    ].map((kind) => byKind(kind).id);

    await owner().page.move({
      id: contract,
      parentId: onboarding,
      position: 0,
    });
    await owner().page.move({
      id: analysis,
      parentId: onboarding,
      position: 0,
    });
    expect(await getChildren(clientId, onboarding)).toEqual([
      analysis,
      contract,
    ]);
    expect(await getChildren(clientId, null)).toEqual([onboarding, branding]);

    // Back to the top level, between the two.
    const moved = await owner().page.move({
      id: contract,
      parentId: null,
      position: 1,
    });
    expect(moved).toMatchObject({ parentId: null, position: 1 });
    expect(await getChildren(clientId, null)).toEqual([
      onboarding,
      contract,
      branding,
    ]);
    expect(await getChildren(clientId, onboarding)).toEqual([analysis]);
  });

  it("rejects moving a page under itself or a descendant", async () => {
    const { clientId } = await setup();
    const top = await owner().page.create({ clientId, title: "Top" });
    const child = await owner().page.create({
      clientId,
      parentId: top.id,
      title: "Child",
    });
    const grandchild = await owner().page.create({
      clientId,
      parentId: child.id,
      title: "Grandchild",
    });

    for (const parentId of [top.id, child.id, grandchild.id]) {
      await expect(
        owner().page.move({ id: top.id, parentId, position: 0 }),
      ).rejects.toMatchObject({
        code: "BAD_REQUEST",
        message: "pages.invalidMove",
      });
    }
    expect(await getChildren(clientId, child.id)).toEqual([grandchild.id]);
  });

  it("rejects moving across clients and answers NOT_FOUND for unknown ids", async () => {
    const { clientId, byKind } = await setup();
    const other = await owner().client.create({
      name: "Beta",
      contactEmail: "b@beta.com",
    });
    const [foreign] = await owner().page.tree({ clientId: other.id });
    const id = byKind("contract").id;

    await expect(
      owner().page.move({ id, parentId: foreign.id, position: 0 }),
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "pages.differentClient",
    });
    await expect(
      owner().page.move({ id, parentId: crypto.randomUUID(), position: 0 }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      owner().page.move({
        id: crypto.randomUUID(),
        parentId: null,
        position: 0,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await getChildren(clientId, null)).toHaveLength(4);
  });
});

describe("page.setShared", () => {
  it("shares and unshares onboarding, contract and analysis pages", async () => {
    const { byKind } = await setup();

    for (const kind of ["onboarding", "contract", "analysis"]) {
      const { id } = byKind(kind);
      expect(await owner().page.setShared({ id, shared: true })).toMatchObject({
        shared: true,
      });
      expect(await owner().page.setShared({ id, shared: false })).toMatchObject(
        {
          shared: false,
        },
      );
    }
  });

  it("rejects branding and custom pages with BAD_REQUEST", async () => {
    const { clientId, byKind } = await setup();
    const custom = await owner().page.create({ clientId, title: "Notes" });

    for (const id of [byKind("branding").id, custom.id]) {
      await expect(
        owner().page.setShared({ id, shared: true }),
      ).rejects.toMatchObject({
        code: "BAD_REQUEST",
        message: "pages.notShareable",
      });
    }
    await expect(
      owner().page.setShared({ id: crypto.randomUUID(), shared: true }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("page.delete", () => {
  it("rejects template pages, and pages holding one, with BAD_REQUEST", async () => {
    const { clientId, byKind } = await setup();
    const holder = await owner().page.create({ clientId, title: "Holder" });
    await owner().page.move({
      id: byKind("analysis").id,
      parentId: holder.id,
      position: 0,
    });

    for (const id of [byKind("onboarding").id, holder.id]) {
      await expect(owner().page.delete({ id })).rejects.toMatchObject({
        code: "BAD_REQUEST",
        message: "pages.templateProtected",
      });
    }
    expect(await owner().page.tree({ clientId })).toHaveLength(5);
  });

  it("deletes a custom page together with its sub-pages", async () => {
    const { clientId } = await setup();
    const top = await owner().page.create({ clientId, title: "Top" });
    await owner().page.create({ clientId, parentId: top.id, title: "Child" });

    expect(await owner().page.delete({ id: top.id })).toEqual({ id: top.id });

    expect(await owner().page.tree({ clientId })).toHaveLength(4);
    await expect(owner().page.delete({ id: top.id })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});

describe("ownerProcedure", () => {
  const id = crypto.randomUUID();
  const procedures = [
    (caller: ReturnType<typeof callerFor>) =>
      caller.page.tree({ clientId: id }),
    (caller: ReturnType<typeof callerFor>) => caller.page.get({ id }),
    (caller: ReturnType<typeof callerFor>) =>
      caller.page.create({ clientId: id, title: "X" }),
    (caller: ReturnType<typeof callerFor>) =>
      caller.page.update({ id, title: "X" }),
    (caller: ReturnType<typeof callerFor>) =>
      caller.page.move({ id, parentId: null, position: 0 }),
    (caller: ReturnType<typeof callerFor>) =>
      caller.page.setShared({ id, shared: true }),
    (caller: ReturnType<typeof callerFor>) => caller.page.delete({ id }),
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
