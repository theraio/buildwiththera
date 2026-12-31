import type { user } from "../db/schemas/auth.ts";
import type { createAuth } from "./utils/better-auth.ts";

export type User = typeof user.$inferSelect;

/** A user as the API sends it. */
export type PublicUser = Pick<User, "id" | "email" | "name">;

export type GoogleCredentials = {
  clientId: string;
  clientSecret: string;
};

export type AuthConfig = {
  /** Signs session cookies (`BETTER_AUTH_SECRET`), or `undefined` when unset (dev). */
  secret: string | undefined;
  /**
   * The origin browsers reach auth at: the web's, which proxies `/api/auth` (`BETTER_AUTH_URL`), or
   * `undefined` when unset (dev).
   */
  baseUrl: string | undefined;
  /** Whether cookies are sent with `Secure` (production only). */
  secureCookies: boolean;
  /** The only email allowed to sign in, lowercased (`OWNER_EMAIL`), or `null` when unset (dev). */
  ownerEmail: string | null;
  /** Sign-in with Google, or `null` when it isn't configured (dev). */
  google: GoogleCredentials | null;
};

export type Auth = ReturnType<typeof createAuth>;
