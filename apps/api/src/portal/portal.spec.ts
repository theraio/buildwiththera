import { FILE_URL_TTL_SECONDS } from "@thera/contracts/files";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { eq } from "drizzle-orm";
import type { Database } from "../db/client.ts";
import { client } from "../db/schemas/client.ts";
import { clientAccess } from "../db/schemas/client-access.ts";
import { file } from "../db/schemas/file.ts";
import { page } from "../db/schemas/page.ts";
import { createTestDatabase } from "../db/test-database.ts";
import type { Storage } from "../files/types.ts";
import { appRouter } from "../trpc/root-router.ts";
import { createCallerFactory } from "../trpc/trpc.ts";
import type { Context } from "../trpc/types.ts";

const OWNER = { id: "u0", email: "owner@example.com", name: "Owner" };
const ANA = { id: "u1", email: "Ana@Acme.com", name: "Ana" };
const createCaller = createCallerFactory(appRouter);

let db: Database;
let close: () => Promise<void>;
let acme: string;
let beta: string;
const storage = {
  put: vi.fn<Storage["put"]>(),
  getSignedUrl: vi.fn<Storage["getSignedUrl"]>(),
};

function callerFor(current: Context["user"]) {
  return createCaller({
    db,
    user: current,
    ownerEmail: OWNER.email,
    storage,
    github: null,
    resHeaders: new Headers(),
  });
}
const ana = () => callerFor(ANA);

async function addPage(
  clientId: string,
  values: Partial<typeof page.$inferInsert>,
) {
  const [row] = await db
    .insert(page)
    .values({
      clientId,
      title: "Page",
      kind: "custom",
      position: 0,
      ...values,
    })
    .returning({ id: page.id });
  return row.id;
}

async function addFile(clientId: string, pageId: string | null) {
  const [row] = await db
    .insert(file)
    .values({
      clientId,
      pageId,
      storageKey: `uploads/${clientId}/${crypto.randomUUID()}.pdf`,
      name: "a.pdf",
      mime: "application/pdf",
      size: 1,
    })
    .returning({ id: file.id });
  return row.id;
}

const withFile = (fileId: string) => [
  { type: "file", props: { url: `thera-file:${fileId}` } },
];

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
});
afterAll(() => close());
beforeEach(async () => {
  storage.getSignedUrl.mockReset().mockResolvedValue("https://s3.test/signed");
  await db.delete(client);
  [{ id: acme }, { id: beta }] = await db
    .insert(client)
    .values([
      { name: "Acme", slug: "acme", contactEmail: "a@acme.com" },
      { name: "Beta", slug: "beta", contactEmail: "b@beta.com" },
    ])
    .returning({ id: client.id });
  await db
    .insert(clientAccess)
    .values({ clientId: acme, email: "ana@acme.com" });
});

describe("portal.pages and page", () => {
  it("lists only shared onboarding, contract and analysis pages, without content", async () => {
    const onboarding = await addPage(acme, {
      kind: "onboarding",
      title: "Onboarding",
      shared: true,
      content: [{ type: "paragraph" }],
    });
    await addPage(acme, { kind: "contract", title: "Unshared contract" });
    await addPage(acme, { kind: "branding", title: "Branding", shared: true });
    await addPage(acme, { kind: "custom", title: "Custom", shared: true });
    await addPage(beta, { kind: "analysis", title: "Beta", shared: true });
    const analysis = await addPage(acme, {
      kind: "analysis",
      title: "Analysis",
      shared: true,
      position: 1,
    });

    const pages = await ana().portal.pages({ slug: "acme" });

    expect(pages.map((row) => row.id)).toEqual([onboarding, analysis]);
    expect(Object.keys(pages[0]).sort()).toEqual([
      "id",
      "kind",
      "title",
      "updatedAt",
    ]);
  });

  it("returns a shared page with its content", async () => {
    const id = await addPage(acme, {
      kind: "contract",
      shared: true,
      content: [{ type: "paragraph" }],
    });

    expect(await ana().portal.page({ slug: "acme", id })).toMatchObject({
      id,
      content: [{ type: "paragraph" }],
    });
  });

  it.each([
    ["an unshared page", { kind: "onboarding", shared: false }],
    ["a shared branding page", { kind: "branding", shared: true }],
    ["a shared custom page", { kind: "custom", shared: true }],
  ] as const)("answers NOT_FOUND for %s", async (_name, values) => {
    const id = await addPage(acme, values);

    await expect(ana().portal.page({ slug: "acme", id })).rejects.toMatchObject(
      { code: "NOT_FOUND", message: "portal.notFound" },
    );
  });

  it("answers NOT_FOUND for another client's page, even one that is shared", async () => {
    const id = await addPage(beta, { kind: "onboarding", shared: true });

    await expect(ana().portal.page({ slug: "acme", id })).rejects.toMatchObject(
      { code: "NOT_FOUND" },
    );
  });

  it("hides a page the moment it is unshared", async () => {
    const id = await addPage(acme, { kind: "onboarding", shared: true });
    expect(await ana().portal.pages({ slug: "acme" })).toHaveLength(1);

    await db.update(page).set({ shared: false });

    expect(await ana().portal.pages({ slug: "acme" })).toEqual([]);
    await expect(ana().portal.page({ slug: "acme", id })).rejects.toMatchObject(
      { code: "NOT_FOUND" },
    );
  });
});

describe("clientProcedure", () => {
  it("answers NOT_FOUND with the same error for another client's slug and a slug that doesn't exist", async () => {
    const forBeta = await ana()
      .portal.pages({ slug: "beta" })
      .catch((error: unknown) => error);
    const forNothing = await ana()
      .portal.pages({ slug: "nothing" })
      .catch((error: unknown) => error);

    for (const error of [forBeta, forNothing]) {
      expect(error).toMatchObject({
        code: "NOT_FOUND",
        message: "portal.notFound",
      });
    }
  });

  it("rejects a guest with UNAUTHORIZED", async () => {
    await expect(
      callerFor(null).portal.pages({ slug: "acme" }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects the owner with FORBIDDEN: the portal is never the owner's path", async () => {
    await db
      .insert(clientAccess)
      .values({ clientId: acme, email: OWNER.email });

    await expect(
      callerFor(OWNER).portal.pages({ slug: "acme" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("matches the session email in any case", async () => {
    await expect(
      callerFor({ ...ANA, email: "ANA@ACME.COM" }).portal.pages({
        slug: "acme",
      }),
    ).resolves.toEqual([]);
  });

  it("locks the client out as soon as their access row is gone, session or not", async () => {
    await db.delete(clientAccess);

    await expect(ana().portal.pages({ slug: "acme" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("rejects a malformed slug without touching the database", async () => {
    await expect(
      ana().portal.pages({ slug: "Not A Slug" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("owner procedures", () => {
  it("reject a client session with FORBIDDEN", async () => {
    const id = crypto.randomUUID();
    const calls = [
      () => ana().client.list(),
      () => ana().client.get({ slug: "acme" }),
      () => ana().page.tree({ clientId: acme }),
      () => ana().page.get({ id }),
      () => ana().page.update({ id, title: "x" }),
      () => ana().page.setShared({ id, shared: true }),
      () => ana().task.list({}),
      () => ana().file.url({ id }),
      () => ana().me.get(),
      () => ana().access.list({ clientId: acme }),
    ];

    for (const call of calls) {
      await expect(call()).rejects.toMatchObject({ code: "FORBIDDEN" });
    }
  });
});

describe("portal.fileUrl", () => {
  async function sharedPageWithFile() {
    const pageId = await addPage(acme, { kind: "onboarding", shared: true });
    const fileId = await addFile(acme, pageId);
    await db
      .update(page)
      .set({ content: withFile(fileId) })
      .where(eq(page.id, pageId));
    return { pageId, fileId };
  }

  it("presigns a file of a shared page that the page references", async () => {
    const { pageId, fileId } = await sharedPageWithFile();

    const result = await ana().portal.fileUrl({ slug: "acme", pageId, fileId });

    expect(result).toEqual({ url: "https://s3.test/signed" });
    expect(storage.getSignedUrl).toHaveBeenCalledWith(
      expect.stringMatching(/^uploads\/.+\.pdf$/),
      FILE_URL_TTL_SECONDS,
    );
  });

  it("refuses a file the page's content doesn't reference", async () => {
    const { pageId } = await sharedPageWithFile();
    const unreferenced = await addFile(acme, pageId);

    await expect(
      ana().portal.fileUrl({ slug: "acme", pageId, fileId: unreferenced }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(storage.getSignedUrl).not.toHaveBeenCalled();
  });

  it("refuses a file uploaded to another page, even if this page's content mentions it", async () => {
    const { pageId } = await sharedPageWithFile();
    const elsewhere = await addPage(acme, { kind: "custom" });
    const fileId = await addFile(acme, elsewhere);
    await db
      .update(page)
      .set({ content: withFile(fileId) })
      .where(eq(page.id, pageId));

    await expect(
      ana().portal.fileUrl({ slug: "acme", pageId, fileId }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("refuses another client's file", async () => {
    const { pageId } = await sharedPageWithFile();
    const betaPage = await addPage(beta, { kind: "onboarding", shared: true });
    const fileId = await addFile(beta, betaPage);
    await db
      .update(page)
      .set({ content: withFile(fileId) })
      .where(eq(page.id, pageId));

    await expect(
      ana().portal.fileUrl({ slug: "acme", pageId, fileId }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it.each([
    ["unshared", { kind: "onboarding", shared: false }],
    ["branding", { kind: "branding", shared: true }],
    ["custom", { kind: "custom", shared: true }],
  ] as const)("refuses a file of a %s page", async (_name, values) => {
    const pageId = await addPage(acme, values);
    const fileId = await addFile(acme, pageId);
    await db
      .update(page)
      .set({ content: withFile(fileId) })
      .where(eq(page.id, pageId));

    await expect(
      ana().portal.fileUrl({ slug: "acme", pageId, fileId }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("refuses a file without a page", async () => {
    const { pageId } = await sharedPageWithFile();
    const loose = await addFile(acme, null);

    await expect(
      ana().portal.fileUrl({ slug: "acme", pageId, fileId: loose }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
