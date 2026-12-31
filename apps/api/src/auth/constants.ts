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

// Client sign-in with an emailed one-time code. Better Auth's endpoint paths (under `API_PATHS.auth`).
export const OTP_SEND_PATH = "/email-otp/send-verification-otp";
export const OTP_SIGN_IN_PATH = "/sign-in/email-otp";

/** Every other email-OTP route (verify-email, password reset, email change, ...): not used, so refused. */
export const OTP_UNUSED_PATH_PATTERN =
  /^\/(?:email-otp\/|forget-password\/email-otp)/;

export const OTP_LENGTH = 6;
export const OTP_EXPIRES_SECONDS = 10 * 60;
export const OTP_ALLOWED_ATTEMPTS = 3;

// Per client IP, per minute, on top of the per-email limit below. Counted whether or not the email
// is listed, so a 429 says nothing about who has access.
export const OTP_RATE_LIMITS = {
  send: 3,
  verify: 5,
} as const;

/**
 * Codes sent per email, counted in the database so the limit survives restarts and holds across API
 * instances. Over it, a send does nothing and answers like any other, so none of it shows who has
 * access. There is no budget on failed attempts: it would let anyone lock a client out for a day.
 * Wrong guesses are bounded by the 3 attempts per code and by this send budget.
 */
export const OTP_BUDGET = {
  sendsPerHour: 5,
  sendsPerDay: 10,
} as const;

export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;

/**
 * Every OTP request takes at least this long to answer, whatever branch it takes (sent, not
 * listed, the owner's, over budget, wrong code), so response time says nothing about who is
 * listed. It is far above the spread of the fast paths; the SMTP send is never waited for.
 */
export const OTP_MIN_RESPONSE_MS = 300;

/** The Better Auth endpoint Google sends the browser back to; the only way the owner signs in. */
export const GOOGLE_CALLBACK_PATH = "/callback/:id";

/** The sign-in errors only a listed email can get (a locked or expired code): shown as a wrong code. */
export const OTP_REWRITTEN_CODES: readonly string[] = [
  "OTP_EXPIRED",
  "TOO_MANY_ATTEMPTS",
];
