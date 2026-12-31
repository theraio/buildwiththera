/** Digits in the sign-in code (the API issues exactly this many). */
export const OTP_LENGTH = 6;

export const EMAIL_FIELD_ID = "portal-email";
export const CODE_FIELD_ID = "portal-code";
export const INSTRUCTION_ID = "portal-instruction";
export const STATUS_ID = "portal-status";

export const MESSAGES = {
  emailInvalid: "Enter a valid email address.",
  codeInvalid: `Enter the ${OTP_LENGTH}-digit code from the email.`,
  // One text for a wrong, expired or used-up code: the API answers all three the same, so it can't say which.
  codeWrong: "That code is wrong or expired. Request a new one.",

  tooManyRequests: "Too many tries. Wait a minute and try again.",
  sendFailed: "We couldn't send the code. Try again.",
  signInFailed: "We couldn't sign you in. Try again.",
  // The same sentence whether or not the email has access: it must never tell which.
  sent: (email: string) =>
    `If ${email} has access, we sent a code. It works for 10 minutes.`,
  resent: (email: string) =>
    `If ${email} has access, we sent a new code. It works for 10 minutes.`,
} as const;
