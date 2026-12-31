import { OTP_EXPIRES_MINUTES, OTP_LENGTH } from "@thera/contracts/auth";

export const INSTRUCTION_ID = "portal-instruction";

export const STATUS_ID = "portal-status";

export const SIGN_IN_ERRORS = {
  codeInvalid: "signIn.codeInvalid",
  codeWrong: "signIn.codeWrong",
  tooManyRequests: "signIn.tooManyRequests",
  sendFailed: "signIn.sendFailed",
  signInFailed: "signIn.signInFailed",
} as const;

export const SIGN_IN_MESSAGES: Record<string, string> = {
  [SIGN_IN_ERRORS.codeInvalid]: `Enter the ${OTP_LENGTH}-digit code from the email.`,
  [SIGN_IN_ERRORS.codeWrong]:
    "That code is wrong or expired. Request a new one.",
  [SIGN_IN_ERRORS.tooManyRequests]:
    "Too many tries. Wait a minute and try again.",
  [SIGN_IN_ERRORS.sendFailed]: "We couldn't send the code. Try again.",
  [SIGN_IN_ERRORS.signInFailed]: "We couldn't sign you in. Try again.",
};

export const CODE_EXPIRY_TEXT = `It works for ${OTP_EXPIRES_MINUTES} minutes.`;
