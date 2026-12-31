import {
  ALLOWED_FILE_MIME_TYPES,
  FILE_ERRORS,
  FILE_URL_SCHEME,
  MAX_FILE_BYTES,
  uploadedFileSchema,
} from "@thera/contracts/files";
import { PROXY_PATHS } from "@thera/contracts/routes";

interface UploadTarget {
  clientId: string;
  pageId: string;
}

/**
 * Uploads a file through the web's `/api/upload` proxy.
 *
 * @param file - The file the user dropped, pasted or picked.
 * @param target - The client (and page) the file belongs to.
 * @returns The URL to keep in the block: `thera-file:<id>`, which never expires; the editor turns
 *   it into a fresh presigned link each time it renders.
 * @throws An `Error` whose message is a contract error key (`files.typeNotAllowed`, `files.tooLarge`, ...).
 *   Type and size are checked here first, so a doomed upload isn't sent.
 */
export async function uploadFile(
  file: File,
  { clientId, pageId }: UploadTarget,
): Promise<string> {
  if (!(ALLOWED_FILE_MIME_TYPES as readonly string[]).includes(file.type)) {
    throw new Error(FILE_ERRORS.typeNotAllowed);
  }
  if (file.size > MAX_FILE_BYTES) throw new Error(FILE_ERRORS.tooLarge);

  const body = new FormData();
  body.set("clientId", clientId);
  body.set("pageId", pageId);
  body.set("file", file);

  let response: Response;
  try {
    response = await fetch(PROXY_PATHS.upload, {
      method: "POST",
      body,
      credentials: "include",
    });
  } catch {
    throw new Error(FILE_ERRORS.uploadFailed);
  }

  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const key =
      result && typeof result === "object" && "error" in result
        ? String(result.error)
        : FILE_ERRORS.uploadFailed;
    throw new Error(key);
  }

  const uploaded = uploadedFileSchema.safeParse(result);
  if (!uploaded.success) throw new Error(FILE_ERRORS.uploadFailed);
  return `${FILE_URL_SCHEME}${uploaded.data.id}`;
}
