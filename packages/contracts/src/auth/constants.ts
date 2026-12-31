// Error keys of the auth procedures, as the error's `message`. The web translates them.
export const AUTH_ERRORS = {
  unauthorized: "auth.unauthorized",
  forbidden: "auth.forbidden",
} as const;

export const OTP_LENGTH = 6;

export const OTP_EXPIRES_MINUTES = 10;

// The `code` of the error every failed code sign-in answers with.
export const OTP_INVALID_CODE = "INVALID_OTP";
