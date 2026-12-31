import {
  FILE_EXTENSIONS,
  type AllowedFileMimeType,
} from "@thera/contracts/files";
import {
  INLINE_MIME_TYPES,
  MAX_FILE_NAME_LENGTH,
  UPLOADS_KEY_PREFIX,
} from "./constants.ts";

/**
 * Narrows a type the client declared to one of the allowed ones.
 *
 * @param declared - The file's `Content-Type`, as the browser sent it (untrusted).
 * @returns The allowed mime type (parameters such as `; charset` dropped, lowercased), or `null`.
 */
export function getAllowedMimeType(
  declared: string,
): AllowedFileMimeType | null {
  const mime = declared.split(";")[0].trim().toLowerCase();
  return Object.hasOwn(FILE_EXTENSIONS, mime)
    ? (mime as AllowedFileMimeType)
    : null;
}

/**
 * Builds the S3 key of an upload. The extension comes from the checked mime type, never from the
 * name the client sent.
 *
 * @param clientId - The client the file belongs to.
 * @param id - The file's id.
 * @param mime - The file's allowed mime type.
 * @returns `uploads/<clientId>/<id><ext>`.
 */
export function getStorageKey(
  clientId: string,
  id: string,
  mime: AllowedFileMimeType,
): string {
  return `${UPLOADS_KEY_PREFIX}/${clientId}/${id}${FILE_EXTENSIONS[mime]}`;
}

/**
 * Builds the `Content-Disposition` S3 stores with the object: `inline` for raster images,
 * `attachment` for everything else. The name is quoted for old clients and also sent
 * percent-encoded (RFC 5987), so any file name stays a valid header.
 *
 * @param name - The file's name, as uploaded.
 * @param mime - The file's allowed mime type.
 * @returns The header value.
 */
export function getContentDisposition(
  name: string,
  mime: AllowedFileMimeType,
): string {
  const type = INLINE_MIME_TYPES.includes(mime) ? "inline" : "attachment";
  const fallback = name.replace(/[^\x20-\x7e]|["\\%]/g, "_");
  return `${type}; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

/**
 * Cleans a name the client sent: no directories, no control or bidi-control characters, a bounded length.
 *
 * @param name - The file name from the multipart part.
 * @returns A name safe to store and put in a header; `"file"` when nothing is left.
 */
export function getSafeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  // Control characters, and bidi controls (they can make "evil\u202Efdp.exe" read as "evilexe.pdf").
  const cleaned = base
    .replace(
      // eslint-disable-next-line no-control-regex
      /[\u0000-\u001f\u007f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,
      "",
    )
    .trim();
  return cleaned.slice(0, MAX_FILE_NAME_LENGTH) || "file";
}

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((byte, index) => bytes[offset + index] === byte);

const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));

/**
 * Checks a file's first bytes against the type it claims, so a renamed script can't pass as an
 * image or PDF. Only the types with a fixed signature are checked (PDF, PNG, JPEG, GIF, WebP);
 * SVG and fonts have none worth trusting and are always stored as downloads.
 *
 * @param mime - The allowed mime type the client declared.
 * @param head - The file's first bytes (at least 1024 are used for a PDF).
 * @returns `false` when the bytes contradict the type; `true` otherwise.
 */
export function matchesFileSignature(
  mime: AllowedFileMimeType,
  head: Uint8Array,
): boolean {
  switch (mime) {
    case "application/pdf": {
      // Readers accept a few junk bytes before the header, within the first KB.
      const text = new TextDecoder("latin1").decode(head.subarray(0, 1024));
      return text.includes("%PDF-");
    }
    case "image/png":
      return startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case "image/jpeg":
      return startsWith(head, [0xff, 0xd8, 0xff]);
    case "image/gif":
      return (
        startsWith(head, ascii("GIF87a")) || startsWith(head, ascii("GIF89a"))
      );
    case "image/webp":
      return (
        startsWith(head, ascii("RIFF")) && startsWith(head, ascii("WEBP"), 8)
      );
    default:
      return true;
  }
}
