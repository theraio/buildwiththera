/** Every object is stored under this prefix, the only one the uploads IAM user can reach. */
export const UPLOADS_KEY_PREFIX = "uploads";

/**
 * The only types opened inline (shown in the browser). Everything else (PDFs, SVGs, fonts) is
 * stored as a download, so opening the link never runs a PDF viewer's scripts, SVG scripts or a
 * font parser in the browser.
 */
export const INLINE_MIME_TYPES: readonly string[] = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
];

/** Longest file name kept; longer ones are cut. */
export const MAX_FILE_NAME_LENGTH = 255;

/** How much of a file's start is read to check it matches its declared type. */
export const SIGNATURE_BYTES = 1024;
