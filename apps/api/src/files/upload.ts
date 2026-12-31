import { AUTH_ERRORS } from "@thera/contracts/auth";
import { COMMON_ERRORS } from "@thera/contracts/common";
import { CLIENT_ERRORS } from "@thera/contracts/clients";
import {
  FILE_ERRORS,
  MAX_FILE_BYTES,
  uploadFieldsSchema,
  type UploadedFile,
} from "@thera/contracts/files";
import { PAGE_ERRORS } from "@thera/contracts/pages";
import { eq } from "drizzle-orm";
import type { Context, Handler } from "hono";
import type { PublicUser } from "../auth/types.ts";
import { isOwnerEmail } from "../auth/utils/owner.ts";
import { client } from "../db/schemas/client.ts";
import { file } from "../db/schemas/file.ts";
import { page } from "../db/schemas/page.ts";
import { MAX_CONCURRENT_UPLOADS, SIGNATURE_BYTES } from "./constants.ts";
import type { Storage } from "./types.ts";
import {
  getAllowedMimeType,
  getContentDisposition,
  getSafeFileName,
  getStorageKey,
  matchesFileSignature,
} from "./utils.ts";

type UploadHandlerOptions = {
  /** Reads the signed-in user from the request's headers. */
  getUser: (headers: Headers) => Promise<PublicUser | null>;
  /** `OWNER_EMAIL`, lowercased, or `null` when unset. */
  ownerEmail: string | null;
  /** The S3 uploads, or `null` when they're disabled. */
  storage: Storage | null;
};

/**
 * Builds the `POST /upload` handler: a multipart request with a `file` part and the fields
 * `clientId` and (optionally) `pageId`. Owner only. It stores the file in S3 and records it.
 * The body's size is capped by a middleware ahead of it (see `server.ts`), so a request over the
 * cap never gets here; the file is also checked on its own, since the body holds other parts.
 *
 * Shortcut: the file is held in memory for the S3 `PutObject` (at most `MAX_FILE_BYTES`, for at
 * most `MAX_CONCURRENT_UPLOADS` requests at a time); upgrade to a multipart upload if the cap grows
 * past what the container can hold.
 *
 * @param options - How to read the session, who the owner is and where files go.
 * @returns The handler. It answers JSON: the file's `{ id, name, mime, size }`, or `{ error }` with a
 *   contract key and `401`, `403`, `400`, `404`, `413`, `429` or `503`.
 */
export function createUploadHandler({
  getUser,
  ownerEmail,
  storage,
}: UploadHandlerOptions): Handler {
  // Each upload is held in memory (the parsed form and the file), so only a few run at once.
  let active = 0;

  async function receive(ctx: Context, target: Storage): Promise<Response> {
    let form: FormData;
    try {
      form = await ctx.req.raw.formData();
    } catch {
      return ctx.json({ error: FILE_ERRORS.fileMissing }, 400);
    }

    const upload = form.get("file");
    if (!(upload instanceof File)) {
      return ctx.json({ error: FILE_ERRORS.fileMissing }, 400);
    }
    const fields = uploadFieldsSchema.safeParse({
      clientId: form.get("clientId"),
      // An empty field counts as absent.
      pageId: form.get("pageId") || undefined,
    });
    if (!fields.success) {
      return ctx.json({ error: fields.error.issues[0].message }, 400);
    }
    const { clientId, pageId } = fields.data;

    if (upload.size > MAX_FILE_BYTES) {
      return ctx.json({ error: FILE_ERRORS.tooLarge }, 413);
    }
    const mime = getAllowedMimeType(upload.type);
    if (!mime) return ctx.json({ error: FILE_ERRORS.typeNotAllowed }, 400);
    // The declared type is the client's word: the file's own first bytes must agree.
    const head = new Uint8Array(
      await upload.slice(0, SIGNATURE_BYTES).arrayBuffer(),
    );
    if (!matchesFileSignature(mime, head)) {
      return ctx.json({ error: FILE_ERRORS.typeNotAllowed }, 400);
    }

    const db = ctx.get("db");
    const [owner] = await db
      .select({ id: client.id })
      .from(client)
      .where(eq(client.id, clientId));
    if (!owner) return ctx.json({ error: CLIENT_ERRORS.notFound }, 404);
    if (pageId) {
      const [target] = await db
        .select({ clientId: page.clientId })
        .from(page)
        .where(eq(page.id, pageId));
      if (!target) return ctx.json({ error: PAGE_ERRORS.notFound }, 404);
      if (target.clientId !== clientId) {
        return ctx.json({ error: PAGE_ERRORS.differentClient }, 400);
      }
    }

    const id = crypto.randomUUID();
    const name = getSafeFileName(upload.name);
    const storageKey = getStorageKey(clientId, id, mime);

    try {
      await target.put({
        key: storageKey,
        body: new Uint8Array(await upload.arrayBuffer()),
        contentType: mime,
        contentDisposition: getContentDisposition(name, mime),
      });
      await db.insert(file).values({
        id,
        clientId,
        pageId: pageId ?? null,
        storageKey,
        name,
        mime,
        size: upload.size,
      });
    } catch (error) {
      console.error("Upload failed:", error);
      return ctx.json({ error: FILE_ERRORS.uploadFailed }, 502);
    }

    const uploaded: UploadedFile = { id, name, mime, size: upload.size };
    return ctx.json(uploaded);
  }

  return async (ctx) => {
    const user = await getUser(ctx.req.raw.headers);
    if (!user) return ctx.json({ error: AUTH_ERRORS.unauthorized }, 401);
    if (!isOwnerEmail(user.email, ownerEmail)) {
      return ctx.json({ error: AUTH_ERRORS.forbidden }, 403);
    }
    if (!storage) return ctx.json({ error: FILE_ERRORS.uploadsDisabled }, 503);
    if (active >= MAX_CONCURRENT_UPLOADS) {
      return ctx.json({ error: COMMON_ERRORS.tooManyRequests }, 429);
    }

    active++;
    try {
      return await receive(ctx, storage);
    } finally {
      active--;
    }
  };
}
