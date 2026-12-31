import { OTP_LENGTH } from "@thera/contracts/auth";
import { API_PATHS } from "@thera/contracts/routes";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { emailOTP } from "better-auth/plugins/email-otp";
import type { Database } from "../../db/client.ts";
import { account, session, user, verification } from "../../db/schemas/auth.ts";
import type { EmailService } from "../../email/types.ts";
import {
  AUTH_COOKIE_PREFIX,
  AUTH_RATE_LIMIT_WINDOW_SECONDS,
  AUTH_RATE_LIMITS,
  CLIENT_IP_HEADER,
  OTP_ALLOWED_ATTEMPTS,
  OTP_EXPIRES_SECONDS,
  OTP_RATE_LIMITS,
  OTP_SEND_PATH,
  OTP_SIGN_IN_PATH,
  SIGN_IN_REFUSED_MESSAGE,
} from "../constants.ts";
import type { AuthConfig } from "../types.ts";
import { createOtpBeforeHook, otpAfterHook } from "./otp-hooks.ts";
import { createOtpGuard } from "./otp-guard.ts";
import { createSendVerificationOtp } from "./otp-send.ts";
import { canCreateSession } from "./session-policy.ts";
import { canCreateUser } from "./user-policy.ts";

/**
 * Builds the Better Auth instance, with sessions stored in `auth.session` and two ways in:
 * Google for the owner (`OWNER_EMAIL`, verified), and an emailed one-time code for the emails in
 * `client_access` (never for the owner's). No email and password.
 *
 * @param db - The Drizzle instance.
 * @param config - Secrets, URLs, owner email and Google's credentials, read once at startup.
 * @param email - Sends the one-time codes.
 * @returns The instance; `createApp()` serves `auth.handler` at `API_PATHS.auth`.
 */
export function createAuth(
  db: Database,
  config: AuthConfig,
  email: EmailService,
) {
  const guard = createOtpGuard(db, config.ownerEmail);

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
    plugins: [
      emailOTP({
        otpLength: OTP_LENGTH,
        expiresIn: OTP_EXPIRES_SECONDS,
        allowedAttempts: OTP_ALLOWED_ATTEMPTS,
        // Encrypted, not hashed: `resendStrategy: "reuse"` needs a code that can be read back.
        storeOTP: "encrypted",
        // Someone else asking for a code can't invalidate the one its owner is typing.
        resendStrategy: "reuse",
        rateLimit: {
          window: AUTH_RATE_LIMIT_WINDOW_SECONDS,
          max: OTP_RATE_LIMITS.send,
        },
        sendVerificationOTP: createSendVerificationOtp(guard, email),
      }),
    ],
    hooks: {
      before: createOtpBeforeHook(guard),
      after: otpAfterHook,
    },
    // Google's access and refresh tokens aren't used after sign-in, but they're credentials: never
    // in plain text. The `id_token` is stored as Google sent it (it's a signed claim, not a grant).
    account: { encryptOAuthTokens: true },
    databaseHooks: {
      user: {
        create: {
          // Runs before the row exists, so a rejected sign-in leaves no user behind. A plain
          // `Error` (not an `APIError`) makes the Google callback redirect to the `errorCallbackURL`
          // with `?error=unable_to_create_user`, instead of answering a bare JSON error.
          before: async (newUser, ctx) => {
            if (
              !(await canCreateUser(
                db,
                config.ownerEmail,
                newUser,
                ctx?.path ?? null,
              ))
            ) {
              throw new Error(SIGN_IN_REFUSED_MESSAGE);
            }
          },
        },
      },
      session: {
        create: {
          // Reads the user through the request's adapter, so one created moments ago is visible.
          before: async (newSession, ctx) => {
            const found = await ctx?.context.internalAdapter.findUserById(
              newSession.userId,
            );
            if (
              !found ||
              !(await canCreateSession(
                db,
                config.ownerEmail,
                found,
                ctx?.path ?? null,
              ))
            ) {
              throw new Error(SIGN_IN_REFUSED_MESSAGE);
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
        [OTP_SEND_PATH]: {
          window: AUTH_RATE_LIMIT_WINDOW_SECONDS,
          max: OTP_RATE_LIMITS.send,
        },
        [OTP_SIGN_IN_PATH]: {
          window: AUTH_RATE_LIMIT_WINDOW_SECONDS,
          max: OTP_RATE_LIMITS.verify,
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
      // Explicit: Better Auth turns origin checks off under NODE_ENV=test otherwise.
      disableOriginCheck: false,
    },
  });
}
