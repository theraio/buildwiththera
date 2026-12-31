import { OTP_INVALID_CODE } from "@thera/contracts/auth";
import {
  APIError,
  createAuthMiddleware,
  formCsrfMiddleware,
  isAPIError,
} from "better-auth/api";
import { z } from "zod";
import {
  OTP_INVALID_MESSAGE,
  OTP_INVALID_TYPE_MESSAGE,
  OTP_REWRITTEN_CODES,
  OTP_SEND_PATH,
  OTP_SIGN_IN_PATH,
  OTP_TYPE_SIGN_IN,
  OTP_UNUSED_PATH_PATTERN,
} from "../constants.ts";
import type { OtpGuard } from "../types.ts";

type HookContext = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];

const signInBodySchema = z
  .object({
    email: z.string(),
    otp: z.string(),
    name: z.string().optional(),
    image: z.string().optional(),
  })
  .and(z.record(z.string(), z.any()));

// Built like the plugin's own, so the body (key order included) and headers are the same whichever
// way a sign-in failed.
const invalidOtpError = () =>
  APIError.from("BAD_REQUEST", {
    message: OTP_INVALID_MESSAGE,
    code: OTP_INVALID_CODE,
  });

// The plugin's own normalization, so the guard and the plugin never disagree about the address.
function readEmail(body: unknown): string | null {
  const value = (body as { email?: unknown } | null)?.email;
  if (typeof value !== "string") return null;
  const lowered = value.toLowerCase();
  return z.email().safeParse(lowered).success ? lowered : null;
}

async function guardSend(ctx: HookContext, guard: OtpGuard) {
  if ((ctx.body as { type?: unknown } | null)?.type !== OTP_TYPE_SIGN_IN) {
    throw new APIError("BAD_REQUEST", { message: OTP_INVALID_TYPE_MESSAGE });
  }
  const to = readEmail(ctx.body);
  if (to && !(await guard.canSend(to))) return ctx.json({ success: true });
}

async function guardSignIn(ctx: HookContext, guard: OtpGuard) {
  if (!signInBodySchema.safeParse(ctx.body).success) throw invalidOtpError();
  const to = readEmail(ctx.body);
  if (to && !(await guard.isEligible(to))) throw invalidOtpError();
}

/**
 * Builds the `hooks.before` for the OTP routes. Nothing in an answer may depend on whether the
 * email is listed, so everything that can refuse a request for its own reason (the unused routes,
 * the origin, the body's shape) runs first, for every email, and only then does the guard look at
 * the email. A refusal is the plugin's own answer.
 *
 * @param guard - The OTP guard.
 * @returns The hook.
 */
export function createOtpBeforeHook(guard: OtpGuard) {
  return createAuthMiddleware(async (ctx) => {
    if (OTP_UNUSED_PATH_PATTERN.test(ctx.path) && ctx.path !== OTP_SEND_PATH) {
      throw new APIError("NOT_FOUND");
    }
    if (ctx.path !== OTP_SEND_PATH && ctx.path !== OTP_SIGN_IN_PATH) return;

    // The plugin runs this only after the guard: a bad Origin would be a 403 for a listed email
    // and a success for any other.
    await formCsrfMiddleware(ctx);

    return ctx.path === OTP_SEND_PATH
      ? guardSend(ctx, guard)
      : guardSignIn(ctx, guard);
  });
}

/**
 * The `hooks.after` that answers a locked or expired code like a wrong one, since only a
 * listed email can have either. It returns a finished `Response`, not a thrown error: a thrown
 * error keeps the original's status, which is part of the answer.
 */
export const otpAfterHook = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== OTP_SIGN_IN_PATH) return;

  const returned = ctx.context.returned;
  const code = isAPIError(returned)
    ? (returned.body as { code?: string } | undefined)?.code
    : undefined;
  if (code && OTP_REWRITTEN_CODES.includes(code)) {
    const error = invalidOtpError();
    return new Response(JSON.stringify(error.body), {
      status: error.statusCode,
      headers: { "content-type": "application/json" },
    });
  }
});
