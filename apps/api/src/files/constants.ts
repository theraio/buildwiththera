import { ALLOWED_FILE_MIME_TYPES } from "@thera/contracts/files";

/** Every object is stored under this prefix, the only one the uploads IAM user can reach. */
export const UPLOADS_KEY_PREFIX = "uploads";

/**
 * The only types opened inline (shown or played in the browser): raster images and videos, each
 * with a signature `matchesFileSignature` checks. Everything else (PDFs, SVGs, fonts) is stored as
 * a download, so opening the link never runs a PDF viewer's scripts, SVG scripts or a font parser
 * in the browser.
 */
export const INLINE_MIME_TYPES: readonly string[] =
  ALLOWED_FILE_MIME_TYPES.filter(
    (mime) =>
      (mime.startsWith("image/") && mime !== "image/svg+xml") ||
      mime.startsWith("video/"),
  );

/** Longest file name kept; longer ones are cut. */
export const MAX_FILE_NAME_LENGTH = 255;

/** How much of a file's start is read to check it matches its declared type. */
export const SIGNATURE_BYTES = 1024;

/**
 * Uploads handled at once per process; more are refused with `429`. Each holds up to
 * `MAX_FILE_BYTES` several times over in memory, so this bounds the container's memory.
 */
export const MAX_CONCURRENT_UPLOADS = 3;
