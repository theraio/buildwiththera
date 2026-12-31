import { Hono } from "hono";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { COMMON_ERRORS } from "@thera/contracts/common";
import { FILE_ERRORS, MAX_FILE_BYTES } from "@thera/contracts/files";
import type { Database } from "../db/client.ts";
import { client } from "../db/schemas/client.ts";
import { file } from "../db/schemas/file.ts";
import { page } from "../db/schemas/page.ts";
import { createTestDatabase } from "../db/test-database.ts";
import { MAX_CONCURRENT_UPLOADS } from "./constants.ts";
import { createUploadHandler } from "./upload.ts";
import type { Storage } from "./types.ts";

const OWNER = { id: "u1", email: "owner@example.com", name: "Owner" };
const OWNER_HEADERS = { cookie: "thera.session_token=owner" };

let db: Database;
let close: () => Promise<void>;
let clientId: string;
let pageId: string;

const storage = {
  put: vi.fn<Storage["put"]>(),
  getSignedUrl: vi.fn<Storage["getSignedUrl"]>(),
};

/** The handler on its own route, as `server.ts` mounts it, with a session per cookie. */
function createTestApp(options: { storage?: Storage | null } = {}) {
  const app = new Hono();
  app.use(async (ctx, next) => {
    ctx.set("db", db);
    await next();
  });
  app.post(
    "/upload",
    createUploadHandler({
      getUser: async (headers) => {
        const cookie = headers.get("cookie");
        if (cookie?.includes("owner")) return OWNER;
        if (cookie?.includes("other")) return { ...OWNER, email: "x@y.com" };
        return null;
      },
      ownerEmail: OWNER.email,
      storage: options.storage === undefined ? storage : options.storage,
    }),
  );
  return app;
}

function upload(
  fields: Record<string, string | File>,
  headers: Record<string, string> = OWNER_HEADERS,
  app = createTestApp(),
) {
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) body.set(name, value);
  return app.request("/upload", { method: "POST", headers, body });
}

const PNG_HEAD = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const SIGNATURES: Record<string, string | Uint8Array<ArrayBuffer>> = {
  "application/pdf": "%PDF-1.7\n",
  "image/png": PNG_HEAD,
  "image/jpeg": new Uint8Array([0xff, 0xd8, 0xff, 0xe0]),
  "image/gif": "GIF89a",
  "image/webp": "RIFF\u0000\u0000\u0000\u0000WEBPVP8 ",
  "image/avif": "\u0000\u0000\u0000\u0018ftypavif",
  "image/heic": "\u0000\u0000\u0000\u0018ftypheic",
  "image/heif": "\u0000\u0000\u0000\u0018ftypmif1",
  "image/bmp": new Uint8Array([
    0x42, 0x4d, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 40, 0, 0, 0,
  ]),
  "image/tiff": new Uint8Array([0x49, 0x49, 0x2a, 0x00]),
  "image/x-icon": new Uint8Array([0, 0, 1, 0]),
  "image/vnd.microsoft.icon": new Uint8Array([0, 0, 1, 0]),
  "video/mp4": "\u0000\u0000\u0000\u0018ftypisom",
  "video/quicktime": "\u0000\u0000\u0000\u0014ftypqt  ",
  "video/webm": new Uint8Array([0x1a, 0x45, 0xdf, 0xa3]),
  "video/x-matroska": new Uint8Array([0x1a, 0x45, 0xdf, 0xa3]),
  "video/ogg": "OggS",
  "video/mpeg": new Uint8Array([0, 0, 1, 0xba]),
};

const pdf = () =>
  new File(["%PDF-1.4"], "Contract v1.pdf", { type: "application/pdf" });

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
});
afterAll(() => close());
beforeEach(async () => {
  storage.put.mockReset().mockResolvedValue(undefined);
  await db.delete(client);
  [{ id: clientId }] = await db
    .insert(client)
    .values({ name: "Acme", slug: "acme", contactEmail: "a@acme.com" })
    .returning({ id: client.id });
  [{ id: pageId }] = await db
    .insert(page)
    .values({ clientId, title: "Notes", position: 0 })
    .returning({ id: page.id });
});

describe("POST /upload", () => {
  it("stores the file in S3 under uploads/<clientId>/<uuid><ext> and records it", async () => {
    const res = await upload({ clientId, pageId, file: pdf() });

    expect(res.status).toBe(200);
    const body = (await res.json()) as { id: string };
    expect(body).toEqual({
      id: expect.any(String),
      name: "Contract v1.pdf",
      mime: "application/pdf",
      size: 8,
    });
    expect(storage.put).toHaveBeenCalledOnce();
    const put = storage.put.mock.calls[0][0];
    expect(put.key).toBe(`uploads/${clientId}/${body.id}.pdf`);
    expect(put.contentType).toBe("application/pdf");
    expect(put.contentDisposition).toMatch(
      /^attachment; filename="Contract v1.pdf"/,
    );
    expect(put.body.byteLength).toBe(8);
    const rows = await db.select().from(file);
    expect(rows).toMatchObject([
      { id: body.id, clientId, pageId, storageKey: put.key, size: 8 },
    ]);
  });

  it("stores raster images and videos inline; PDFs, SVGs and fonts are downloads, so opening the link can't run anything", async () => {
    const video = await upload({
      clientId,
      file: new File([SIGNATURES["video/mp4"]], "intro.mp4", {
        type: "video/mp4",
      }),
    });
    expect(video.status).toBe(200);
    expect(storage.put.mock.calls[0][0].contentDisposition).toMatch(
      /^inline; filename="intro.mp4"/,
    );
    storage.put.mockClear();

    for (const [type, name] of [
      ["image/svg+xml", "logo.svg"],
      ["font/woff2", "brand.woff2"],
    ]) {
      const res = await upload({
        clientId,
        file: new File(["x"], name, { type }),
      });
      expect(res.status).toBe(200);
    }

    expect(
      storage.put.mock.calls.map(([put]) => put.contentDisposition),
    ).toEqual([
      expect.stringMatching(/^attachment; filename="logo.svg"/),
      expect.stringMatching(/^attachment; filename="brand.woff2"/),
    ]);
  });

  it("takes the extension from the checked type, not from the file's name", async () => {
    await upload({
      clientId,
      file: new File([PNG_HEAD], "evil.html", { type: "image/png" }),
    });

    const put = storage.put.mock.calls[0][0];
    expect(put.key).toMatch(/\.png$/);
    expect(put.contentDisposition).toMatch(/^inline;/);
  });

  it("accepts each type with the right signature", async () => {
    for (const [type, head] of Object.entries(SIGNATURES)) {
      const res = await upload({
        clientId,
        file: new File([head], "f", { type }),
      });

      expect(res.status, type).toBe(200);
    }
  });

  it("rejects a file whose first bytes contradict its declared type with 400", async () => {
    const script = "<script>alert(1)</script>";
    for (const type of Object.keys(SIGNATURES)) {
      const res = await upload({
        clientId,
        file: new File([script], "f", { type }),
      });

      expect(res.status, type).toBe(400);
      expect(await res.json()).toEqual({ error: FILE_ERRORS.typeNotAllowed });
    }
    // A PNG sent as a JPEG is a mismatch too.
    const swapped = await upload({
      clientId,
      file: new File([PNG_HEAD], "f", { type: "image/jpeg" }),
    });
    expect(swapped.status).toBe(400);
    expect(storage.put).not.toHaveBeenCalled();
    expect(await db.select().from(file)).toEqual([]);
  });

  it("answers 401 without a session and 403 for anyone but the owner, storing nothing", async () => {
    const anonymous = await upload({ clientId, file: pdf() }, {});
    const other = await upload({ clientId, file: pdf() }, { cookie: "other" });

    expect(anonymous.status).toBe(401);
    expect(await anonymous.json()).toEqual({ error: "auth.unauthorized" });
    expect(other.status).toBe(403);
    expect(await other.json()).toEqual({ error: "auth.forbidden" });
    expect(storage.put).not.toHaveBeenCalled();
  });

  it("rejects a type outside the allowlist with 400", async () => {
    for (const [type, name] of [
      ["text/html", "page.html"],
      ["application/javascript", "a.js"],
      ["application/octet-stream", "a.bin"],
      ["", "no-type"],
    ]) {
      const res = await upload({
        clientId,
        file: new File(["x"], name, { type }),
      });

      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: FILE_ERRORS.typeNotAllowed });
    }
    expect(storage.put).not.toHaveBeenCalled();
  });

  it("rejects a file over the size cap with 413, and accepts one at the cap", async () => {
    const big = (size: number) => {
      const bytes = new Uint8Array(size);
      bytes.set(new TextEncoder().encode("%PDF-1.7"));
      return new File([bytes], "big.pdf", { type: "application/pdf" });
    };

    const over = await upload({ clientId, file: big(MAX_FILE_BYTES + 1) });
    expect(over.status).toBe(413);
    expect(await over.json()).toEqual({ error: FILE_ERRORS.tooLarge });
    expect(storage.put).not.toHaveBeenCalled();

    expect((await upload({ clientId, file: big(MAX_FILE_BYTES) })).status).toBe(
      200,
    );
  });

  it("refuses uploads past the concurrency cap with 429, and takes new ones once a slot frees up", async () => {
    const releases: (() => void)[] = [];
    storage.put.mockImplementation(
      () => new Promise<void>((resolve) => releases.push(resolve)),
    );
    const app = createTestApp();
    const running = Array.from({ length: MAX_CONCURRENT_UPLOADS }, () =>
      upload({ clientId, file: pdf() }, OWNER_HEADERS, app),
    );
    await vi.waitFor(() =>
      expect(releases).toHaveLength(MAX_CONCURRENT_UPLOADS),
    );

    const refused = await upload({ clientId, file: pdf() }, OWNER_HEADERS, app);

    expect(refused.status).toBe(429);
    expect(await refused.json()).toEqual({
      error: COMMON_ERRORS.tooManyRequests,
    });
    releases.forEach((release) => release());
    expect((await Promise.all(running)).map((res) => res.status)).toEqual(
      Array(MAX_CONCURRENT_UPLOADS).fill(200),
    );
    storage.put.mockResolvedValue(undefined);
    expect(
      (await upload({ clientId, file: pdf() }, OWNER_HEADERS, app)).status,
    ).toBe(200);
  });

  it("rejects a request without a file, or with a bad client or page id, with 400", async () => {
    const noFile = await upload({ clientId });
    const badClient = await upload({ clientId: "nope", file: pdf() });
    const badPage = await upload({ clientId, pageId: "nope", file: pdf() });
    const notMultipart = await createTestApp().request("/upload", {
      method: "POST",
      headers: { ...OWNER_HEADERS, "content-type": "application/json" },
      body: "{}",
    });

    expect(noFile.status).toBe(400);
    expect(await noFile.json()).toEqual({ error: FILE_ERRORS.fileMissing });
    expect(badClient.status).toBe(400);
    expect(badPage.status).toBe(400);
    expect(notMultipart.status).toBe(400);
  });

  it("answers 404 for a client or page that doesn't exist, and 400 for another client's page", async () => {
    const [other] = await db
      .insert(client)
      .values({ name: "Other", slug: "other", contactEmail: "o@o.com" })
      .returning({ id: client.id });

    const missingClient = await upload({
      clientId: crypto.randomUUID(),
      file: pdf(),
    });
    const missingPage = await upload({
      clientId,
      pageId: crypto.randomUUID(),
      file: pdf(),
    });
    const foreignPage = await upload({
      clientId: other.id,
      pageId,
      file: pdf(),
    });

    expect(missingClient.status).toBe(404);
    expect(missingPage.status).toBe(404);
    expect(foreignPage.status).toBe(400);
    expect(storage.put).not.toHaveBeenCalled();
  });

  it("answers 503 when uploads are disabled", async () => {
    const res = await upload(
      { clientId, file: pdf() },
      OWNER_HEADERS,
      createTestApp({ storage: null }),
    );

    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: FILE_ERRORS.uploadsDisabled });
  });

  it("answers 502, without recording the file, when S3 fails", async () => {
    storage.put.mockRejectedValue(new Error("boom"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await upload({ clientId, file: pdf() });

    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: FILE_ERRORS.uploadFailed });
    expect(await db.select().from(file)).toEqual([]);
  });
});
