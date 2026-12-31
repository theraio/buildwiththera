import type { StorageConfig } from "./types.ts";

/**
 * Reads the uploads' S3 settings from `S3_BUCKET`, `S3_REGION`, `UPLOADS_AWS_ACCESS_KEY_ID`,
 * `UPLOADS_AWS_SECRET_ACCESS_KEY` and the optional `AWS_ENDPOINT_URL` (ignored in production).
 *
 * @returns The settings, or `null` when any is unset outside production: uploads are then disabled
 *   (`POST /upload` and `file.url` answer 503) so `pnpm dev` needs no S3.
 * @throws In production, if any of the four is missing, so a misconfigured server fails at startup.
 */
export function getStorageConfig(): StorageConfig | null {
  const {
    S3_BUCKET,
    S3_REGION,
    UPLOADS_AWS_ACCESS_KEY_ID,
    UPLOADS_AWS_SECRET_ACCESS_KEY,
    AWS_ENDPOINT_URL,
  } = process.env;

  const missing = [
    !S3_BUCKET && "S3_BUCKET",
    !S3_REGION && "S3_REGION",
    !UPLOADS_AWS_ACCESS_KEY_ID && "UPLOADS_AWS_ACCESS_KEY_ID",
    !UPLOADS_AWS_SECRET_ACCESS_KEY && "UPLOADS_AWS_SECRET_ACCESS_KEY",
  ].filter(Boolean);

  if (missing.length > 0) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(`${missing.join(", ")} not set — see .env.example`);
    }
    return null;
  }

  // A custom endpoint is for local stand-ins only: in production it could point the uploads (and
  // their credentials) at another server, so it's dropped.
  const isProduction = process.env.NODE_ENV === "production";
  if (isProduction && AWS_ENDPOINT_URL) {
    console.warn("AWS_ENDPOINT_URL is ignored in production");
  }

  return {
    bucket: S3_BUCKET!,
    region: S3_REGION!,
    accessKeyId: UPLOADS_AWS_ACCESS_KEY_ID!,
    secretAccessKey: UPLOADS_AWS_SECRET_ACCESS_KEY!,
    endpoint: (!isProduction && AWS_ENDPOINT_URL) || null,
  };
}
