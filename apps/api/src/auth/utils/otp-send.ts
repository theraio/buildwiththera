import { OTP_EXPIRES_MINUTES } from "@thera/contracts/auth";
import type { EmailService } from "../../email/types.ts";
import { getOtpEmail } from "../../email/utils.ts";
import { OTP_TYPE_SIGN_IN } from "../constants.ts";
import type { OtpGuard } from "../types.ts";

type SendVerificationOtpParams = { email: string; otp: string; type: string };

function logSendFailure(error: unknown) {
  // Never log the message: in dev it would hold the code.
  console.error(
    "Sign-in code email failed:",
    error instanceof Error ? error.name : "unknown error",
  );
}

/**
 * Builds the plugin's `sendVerificationOTP`. The email is not awaited: waiting for it would tell a
 * listed email from an unlisted one. Eligibility is checked again, so nothing is ever sent to
 * anyone the `before` hook wouldn't have let through.
 *
 * @param guard - The OTP guard.
 * @param email - Sends the message.
 * @returns The function Better Auth calls with each code.
 */
export function createSendVerificationOtp(
  guard: OtpGuard,
  email: EmailService,
) {
  return async ({ email: to, otp, type }: SendVerificationOtpParams) => {
    if (type !== OTP_TYPE_SIGN_IN || !(await guard.isEligible(to))) return;
    void email
      .send(getOtpEmail(to, otp, OTP_EXPIRES_MINUTES))
      .catch(logSendFailure);
  };
}
