import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import {
  APIError,
  createAuthMiddleware,
  formCsrfMiddleware,
  isAPIError,
} from "better-auth/api";
import { emailOTP } from "better-auth/plugins/email-otp";
import { z } from "zod";
import { hasClientAccess } from "../../access/utils.ts";
import type { Database } from "../../db/client.ts";
import { account, session, user, verification } from "../../db/schemas/auth.ts";
import { API_PATHS } from "@thera/contracts/routes";
import { getOtpEmail } from "../../email/utils.ts";
import type { EmailService } from "../../email/types.ts";
import {
  AUTH_COOKIE_PREFIX,
  AUTH_RATE_LIMIT_WINDOW_SECONDS,
  AUTH_RATE_LIMITS,
  CLIENT_IP_HEADER,
  OTP_ALLOWED_ATTEMPTS,
  OTP_REWRITTEN_CODES,
  OTP_EXPIRES_SECONDS,
  OTP_LENGTH,
  OTP_RATE_LIMITS,
  OTP_SEND_PATH,
  OTP_SIGN_IN_PATH,
  OTP_UNUSED_PATH_PATTERN,
} from "../constants.ts";
import type { AuthConfig } from "../types.ts";
import { isOwnerEmail } from "./owner.ts";
import { createOtpGuard } from "./otp-guard.ts";
import { canCreateSession } from "./session-policy.ts";

// The error every failed sign-in answers with, built like the plugin's own so the body (key order
// included) and headers are the same whichever way it failed.
// The sign-in route's body, as the plugin declares it (email and otp strings, name and image
// optional strings, anything else passes through).
const signInBodySchema = z
  .object({
    email: z.string(),
    otp: z.string(),
    name: z.string().optional(),
    image: z.string().optional(),
  })
  .and(z.record(z.string(), z.any()));

const invalidOtpError = () =>
  APIError.from("BAD_REQUEST", { message: "Invalid OTP", code: "INVALID_OTP" });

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
  // Same normalization as the email-OTP plugin's own, so this guard and the plugin never disagree
  // about which address a request means (and a malformed one falls through to the plugin's 400,
  // whatever the address).
  const readEmail = (body: unknown): string | null => {
    const value = (body as { email?: unknown } | null)?.email;
    if (typeof value !== "string") return null;
    const lowered = value.toLowerCase();
    return z.email().safeParse(lowered).success ? lowered : null;
  };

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
        // Encrypted with the auth secret (not plain, not hashed): a database read doesn't reveal a
        // live code, and "reuse" below needs a code that can be read back to send it again.
        storeOTP: "encrypted",
        // Asking again while a code is live sends that same code (and extends it), so someone
        // else requesting codes for an email can't invalidate the one its owner is typing.
        resendStrategy: "reuse",
        rateLimit: {
          window: AUTH_RATE_LIMIT_WINDOW_SECONDS,
          max: OTP_RATE_LIMITS.send,
        },
        // Not awaited: the email takes far longer than the lookup, and waiting for it would tell
        // a listed email from an unlisted one. Eligibility is checked again here, so this never
        // sends to anyone `before` (below) wouldn't have let through.
        sendVerificationOTP: async ({ email: to, otp, type }) => {
          if (type !== "sign-in" || !(await guard.isEligible(to))) return;
          void email
            .send(getOtpEmail(to, otp, OTP_EXPIRES_SECONDS / 60))
            .catch((error: unknown) => {
              // Never log the message: in dev it would hold the code.
              console.error(
                "Sign-in code email failed:",
                error instanceof Error ? error.name : "unknown error",
              );
            });
        },
      }),
    ],
    hooks: {
      // Runs before the OTP routes, ahead of anything being stored or sent. Whatever it decides,
      // nothing in the answer may depend on whether the email is listed: so everything that can
      // refuse a request for a reason of its own (the origin, the body's shape) runs first, for
      // every email, and only then does the guard look at the email. Every answer is the plugin's
      // own, and the handler holds all of them to the same minimum time (see `withMinimumDuration`
      // in server.ts): a hook that answers early never reaches `after`.
      before: createAuthMiddleware(async (ctx) => {
        if (
          OTP_UNUSED_PATH_PATTERN.test(ctx.path) &&
          ctx.path !== OTP_SEND_PATH
        ) {
          throw new APIError("NOT_FOUND");
        }
        if (ctx.path !== OTP_SEND_PATH && ctx.path !== OTP_SIGN_IN_PATH) return;

        // The plugin runs this check too, but only once the guard has let a request through: a bad
        // Origin or a cross-site navigation would be refused (403) for a listed email and answered
        // like a success for any other. Same check, same errors, now first.
        await formCsrfMiddleware(ctx);

        if (ctx.path === OTP_SEND_PATH) {
          // Only sign-in codes exist here (verify-email, reset and change-email are unused).
          if ((ctx.body as { type?: unknown } | null)?.type !== "sign-in") {
            throw new APIError("BAD_REQUEST", { message: "Invalid OTP type" });
          }
          const to = readEmail(ctx.body);
          // Unlisted, the owner's, or over budget: store nothing, send nothing, and answer exactly
          // like the plugin does on success.
          if (to && !(await guard.canSend(to))) {
            return ctx.json({ success: true });
          }
        }

        if (ctx.path === OTP_SIGN_IN_PATH) {
          // The plugin validates the body after this hook; a malformed one would get its own
          // validation error for a listed email and "invalid code" for the rest. So the shape is
          // checked here, for everyone, and a malformed body is "invalid code" for everyone.
          if (!signInBodySchema.safeParse(ctx.body).success) {
            throw invalidOtpError();
          }
          const to = readEmail(ctx.body);
          // Signing in by code is for client emails only. Without this, a code for the owner's
          // email (the owner already has a user) would open an owner session.
          if (to && !(await guard.isEligible(to))) throw invalidOtpError();
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== OTP_SIGN_IN_PATH) return;

        const returned = ctx.context.returned;
        const code = isAPIError(returned)
          ? (returned.body as { code?: string } | undefined)?.code
          : undefined;
        // A locked or expired code answers differently from a wrong one, and only a listed email
        // can have either: say "invalid" for all, so the answer can't tell listed from unlisted.
        // Returned as a finished response, not thrown: a thrown error keeps the original's status
        // (403 for a locked code), and the status is part of the answer.
        if (code && OTP_REWRITTEN_CODES.includes(code)) {
          return new Response(JSON.stringify(invalidOtpError().body), {
            status: invalidOtpError().statusCode,
            headers: { "content-type": "application/json" },
          });
        }
      }),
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
          // Two ways in, nothing else:
          // - the owner, with an email the provider verified, never through an emailed code;
          // - an email with a `client_access` row, through the emailed code (the code proves they
          //   own the address, so it is verified), and never the owner's.
          before: async (newUser, ctx) => {
            const address = newUser.email.toLowerCase();
            const byCode = ctx?.path === OTP_SIGN_IN_PATH;
            const isOwner = isOwnerEmail(address, config.ownerEmail);

            if (isOwner && newUser.emailVerified === true && !byCode) return;
            if (
              !isOwner &&
              byCode &&
              newUser.emailVerified === true &&
              (await hasClientAccess(db, address))
            ) {
              return;
            }
            throw new Error("Not allowed to sign in");
          },
        },
      },
      session: {
        create: {
          // The last check, on the credential itself: see `canCreateSession` for who gets one and
          // how. Reads the user through the request's own adapter, so a user created moments ago
          // in the same request is visible.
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
              throw new Error("Not allowed to sign in");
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
      // Explicit: Better Auth switches origin checks off under NODE_ENV=test unless this is set,
      // and the OTP routes' answers depend on them.
      disableOriginCheck: false,
    },
  });
}
