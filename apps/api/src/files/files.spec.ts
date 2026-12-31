import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { FILE_URL_TTL_SECONDS } from "@thera/contracts/files";
import type { Database } from "../db/client.ts";
import { client } from "../db/schemas/client.ts";
import { file } from "../db/schemas/file.ts";
import { createTestDatabase } from "../db/test-database.ts";
import { appRouter } from "../trpc/root-router.ts";
import { createCallerFactory } from "../trpc/trpc.ts";
import type { Context } from "../trpc/types.ts";
import type { Storage } from "./types.ts";

const OWNER = { id: "u1", email: "owner@example.com", name: "Owner" };
const createCaller = createCallerFactory(appRouter);

let db: Database;
let close: () => Promise<void>;
let fileId: string;

const storage = {
  put: vi.fn<Storage["put"]>(),
  getSignedUrl: vi.fn<Storage["getSignedUrl"]>(),
};

function callerFor(
  user: Context["user"],
  contextStorage: Storage | null = storage,
) {
  return createCaller({
    db,
    user,
    ownerEmail: OWNER.email,
    storage: contextStorage,
    github: null,
    resHeaders: new Headers(),
  });
}

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
});
afterAll(() => close());
beforeEach(async () => {
  storage.getSignedUrl.mockReset().mockResolvedValue("https://s3.test/signed");
  await db.delete(client);
  const [owner] = await db
    .insert(client)
    .values({ name: "Acme", slug: "acme", contactEmail: "a@acme.com" })
    .returning({ id: client.id });
  [{ id: fileId }] = await db
    .insert(file)
    .values({
      clientId: owner.id,
      storageKey: `uploads/${owner.id}/abc.pdf`,
      name: "a.pdf",
      mime: "application/pdf",
      size: 1,
    })
    .returning({ id: file.id });
});

describe("file.url", () => {
  it("presigns the stored object's key for 5 minutes", async () => {
    const result = await callerFor(OWNER).file.url({ id: fileId });

    expect(result).toEqual({ url: "https://s3.test/signed" });
    expect(storage.getSignedUrl).toHaveBeenCalledWith(
      expect.stringMatching(/^uploads\/.+\/abc\.pdf$/),
      FILE_URL_TTL_SECONDS,
    );
    expect(FILE_URL_TTL_SECONDS).toBe(300);
  });

  it("rejects a call without a session with UNAUTHORIZED and any other user with FORBIDDEN", async () => {
    await expect(
      callerFor(null).file.url({ id: fileId }),
    ).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
    await expect(
      callerFor({ ...OWNER, email: "x@y.com" }).file.url({ id: fileId }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(storage.getSignedUrl).not.toHaveBeenCalled();
  });

  it("answers NOT_FOUND for a file that doesn't exist", async () => {
    await expect(
      callerFor(OWNER).file.url({ id: crypto.randomUUID() }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", message: "files.notFound" });
  });

  it("rejects an id that isn't a uuid with BAD_REQUEST", async () => {
    await expect(
      callerFor(OWNER).file.url({ id: "nope" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("answers SERVICE_UNAVAILABLE when uploads are disabled", async () => {
    await expect(
      callerFor(OWNER, null).file.url({ id: fileId }),
    ).rejects.toMatchObject({
      code: "SERVICE_UNAVAILABLE",
      message: "files.uploadsDisabled",
    });
  });
});
