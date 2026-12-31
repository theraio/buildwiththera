import type { Database } from "../db/client.ts";
import type { user } from "../db/schemas/auth.ts";
import type { createAuth } from "./utils/better-auth.ts";
import type { createOtpGuard } from "./utils/otp-guard.ts";

export type User = typeof user.$inferSelect;

/** A user as the API sends it. */
export type PublicUser = Pick<User, "id" | "email" | "name">;

/** What a sign-in policy needs to know about the account being signed in. */
export type SignInUser = Pick<User, "email" | "emailVerified">;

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

export type OtpGuard = ReturnType<typeof createOtpGuard>;

/** What the guard's budget queries need: a database or a transaction. */
export type SelectableDb = Pick<Database, "select">;
