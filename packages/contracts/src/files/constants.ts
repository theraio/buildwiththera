// Error keys the file procedures and `POST /upload` return as the error's `message`. The web
// translates them.
export const FILE_ERRORS = {
  idInvalid: "files.idInvalid",
  notFound: "files.notFound",
  fileMissing: "files.fileMissing",
  typeNotAllowed: "files.typeNotAllowed",
  tooLarge: "files.tooLarge",
  uploadsDisabled: "files.uploadsDisabled",
  uploadFailed: "files.uploadFailed",
} as const;

/**
 * Largest file the owner can upload. Sized for videos (a PDF or image is far smaller). The API
 * holds the file in memory while it stores it, so this is also what one upload can cost it.
 */
export const MAX_FILE_BYTES = 100 * 1024 * 1024;

/**
 * Largest `POST /upload` request body: the file plus the multipart framing and the other fields.
 * The web proxy and the API both enforce it.
 */
export const MAX_UPLOAD_BODY_BYTES = MAX_FILE_BYTES + 256 * 1024;

/** Each type an upload may have, with the extension its object gets in S3. */
export const FILE_EXTENSIONS = {
  "application/pdf": ".pdf",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
  "image/heic": ".heic",
  "image/heif": ".heif",
  "image/bmp": ".bmp",
  "image/tiff": ".tiff",
  "image/x-icon": ".ico",
  "image/vnd.microsoft.icon": ".ico",
  "image/svg+xml": ".svg",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
  "video/ogg": ".ogv",
  "video/x-matroska": ".mkv",
  "video/mpeg": ".mpeg",
  "font/woff": ".woff",
  "font/woff2": ".woff2",
  "font/ttf": ".ttf",
  "font/otf": ".otf",
} as const;

/** The mime types `POST /upload` accepts: PDF, images, videos and fonts. */
export const ALLOWED_FILE_MIME_TYPES = Object.keys(
  FILE_EXTENSIONS,
) as (keyof typeof FILE_EXTENSIONS)[];

/**
 * Prefix of the URL stored in a BlockNote file block (`thera-file:<id>`). It never expires, unlike
 * the presigned URL `file.url` turns it into at render time.
 */
export const FILE_URL_SCHEME = "thera-file:";

/** How long a presigned URL from `file.url` works. */
export const FILE_URL_TTL_SECONDS = 5 * 60;
