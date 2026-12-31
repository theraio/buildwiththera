import type { PublicUser } from "../auth/types.ts";
import type { Database } from "../db/client.ts";
import type { Storage } from "../files/types.ts";
import type { GitHub } from "../github/types.ts";

export type Context = {
  db: Database;
  /** The signed-in user, from the session cookie, or `null`. */
  user: PublicUser | null;
  /** The only email `ownerProcedure` accepts, lowercased, or `null` when none is configured. */
  ownerEmail: string | null;
  /** The S3 uploads, or `null` when they're disabled (no S3 settings outside production). */
  storage: Storage | null;
  /** The GitHub App client, or `null` when it isn't configured (no settings outside production). */
  github: GitHub | null;
  /** Headers added to the HTTP response, e.g. `Set-Cookie`. */
  resHeaders: Headers;
};

/** Invalid input's messages, keyed by field path. Sent as `error.data.fieldErrors`. */
export type FieldErrors = Record<string, string[]>;
