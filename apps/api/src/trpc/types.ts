import type { Database } from "../db/client.ts";

export type Context = {
  db: Database;
  /** Headers added to the HTTP response, e.g. `Set-Cookie`. */
  resHeaders: Headers;
};

/** Invalid input's messages, keyed by field path. Sent as `error.data.fieldErrors`. */
export type FieldErrors = Record<string, string[]>;
