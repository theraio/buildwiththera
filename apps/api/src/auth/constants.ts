import { OTP_EXPIRES_MINUTES } from "@thera/contracts/auth";

export const AUTH_COOKIE_PREFIX = "thera";

export const SESSION_COOKIE_PATTERN = new RegExp(
  `(?:^|;\\s*)(?:__Secure-)?${AUTH_COOKIE_PREFIX}\\.session_token=`,
);

export const CLIENT_IP_HEADER = "x-forwarded-for";

export const MIN_SECRET_LENGTH = 32;

export const AUTH_RATE_LIMIT_WINDOW_SECONDS = 60;

export const AUTH_RATE_LIMITS = {
  default: 60,
  signIn: 10,
} as const;

export const SIGN_IN_REFUSED_MESSAGE = "Not allowed to sign in";

// Better Auth's endpoint paths, under `API_PATHS.auth`.
export const OTP_SEND_PATH = "/email-otp/send-verification-otp";
export const OTP_SIGN_IN_PATH = "/sign-in/email-otp";

export const OTP_UNUSED_PATH_PATTERN =
  /^\/(?:email-otp\/|forget-password\/email-otp)/;

export const OTP_TYPE_SIGN_IN = "sign-in";
export const OTP_INVALID_MESSAGE = "Invalid OTP";
export const OTP_INVALID_TYPE_MESSAGE = "Invalid OTP type";

export const OTP_EXPIRES_SECONDS = OTP_EXPIRES_MINUTES * 60;
export const OTP_ALLOWED_ATTEMPTS = 3;

// Counted whether or not the email is listed, so a 429 says nothing about who has access.
export const OTP_RATE_LIMITS = {
  send: 3,
  verify: 5,
} as const;

export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;

// No budget on failed attempts: it would let anyone lock a client out.
export const OTP_BUDGET = {
  sendsPerHour: 5,
  sendsPerDay: 10,
} as const;

// Far above the spread of the fast paths, so response time can't tell listed emails apart.
export const OTP_MIN_RESPONSE_MS = 300;

export const GOOGLE_CALLBACK_PATH = "/callback/:id";

// Only a listed email can get these (a locked or expired code).
export const OTP_REWRITTEN_CODES: readonly string[] = [
  "OTP_EXPIRED",
  "TOO_MANY_ATTEMPTS",
];
