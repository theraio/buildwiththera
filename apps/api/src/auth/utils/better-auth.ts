import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import type { Database } from "../../db/client.ts";
import { account, session, user, verification } from "../../db/schemas/auth.ts";
import { API_PATHS } from "@thera/contracts/routes";
import {
  AUTH_COOKIE_PREFIX,
  AUTH_RATE_LIMIT_WINDOW_SECONDS,
  AUTH_RATE_LIMITS,
  CLIENT_IP_HEADER,
} from "../constants.ts";
import type { AuthConfig } from "../types.ts";

/**
 * Builds the Better Auth instance: Google as the only sign-in method (no email and password),
 * limited to the owner's email, with sessions stored in `auth.session`.
 *
 * @param db - The Drizzle instance.
 * @param config - Secrets, URLs, owner email and Google's credentials, read once at startup.
 * @returns The instance; `createApp()` serves `auth.handler` at `API_PATHS.auth`.
 */
export function createAuth(db: Database, config: AuthConfig) {
  return betterAuth({
    secret: config.secret,
    baseURL: config.baseUrl,
    basePath: API_PATHS.auth,
    // Better Auth rejects cross-origin state-changing requests from any other origin.
    trustedOrigins: config.baseUrl ? [new URL(config.baseUrl).origin] : [],
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user, session, account, verification },
    }),
    socialProviders: config.google ? { google: config.google } : {},
    // Google's access and refresh tokens aren't used after sign-in, but they're credentials: never
    // in plain text. The `id_token` is stored as Google sent it (it's a signed claim, not a grant).
    account: { encryptOAuthTokens: true },
    databaseHooks: {
      user: {
        create: {
          // Runs before the row exists, so a rejected sign-in leaves no user behind. A plain
          // `Error` (not an `APIError`) makes the Google callback redirect to the `errorCallbackURL`
          // with `?error=unable_to_create_user`, instead of answering a bare JSON error.
          // The email must also be verified, so an unverified address can't claim the owner's.
          before: async (newUser) => {
            if (
              newUser.email.toLowerCase() !== config.ownerEmail ||
              newUser.emailVerified !== true
            ) {
              throw new Error("Only the owner can sign in");
            }
          },
        },
      },
    },
    // On in every environment (Better Auth's default is production only), in memory like the
    // tRPC limits: each API instance counts separately.
    rateLimit: {
      enabled: true,
      window: AUTH_RATE_LIMIT_WINDOW_SECONDS,
      max: AUTH_RATE_LIMITS.default,
      customRules: {
        "/sign-in/social": {
          window: AUTH_RATE_LIMIT_WINDOW_SECONDS,
          max: AUTH_RATE_LIMITS.signIn,
        },
      },
    },
    advanced: {
      cookiePrefix: AUTH_COOKIE_PREFIX,
      useSecureCookies: config.secureCookies,
      defaultCookieAttributes: { sameSite: "lax", httpOnly: true },
      // Every other table's `user_id` is a uuid foreign key.
      database: { generateId: "uuid" },
      // The web proxy sets this header to the trusted client IP.
      ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
    },
  });
}
