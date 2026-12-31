// Where Better Auth serves its routes (`/api/auth/sign-in/social`, …). The web proxies the same
// path to the API, so Google's callback points at the web's origin.
export const AUTH_BASE_PATH = "/api/auth";

// Better Auth's cookies are `thera.session_token`, etc. (`__Secure-thera.…` in production).
export const AUTH_COOKIE_PREFIX = "thera";

// Header the web proxy sets to the trusted client IP (never the client's own value), which Better
// Auth reads for its rate limits.
export const CLIENT_IP_HEADER = "x-forwarded-for";

// Used only outside production, so `pnpm dev` and specs run without setup. Production refuses it.
export const DEV_SECRET = "thera-dev-only-secret-do-not-use-in-production";

export const DEV_BASE_URL = "http://localhost:3000";

// Secrets shorter than this are refused in production.
export const MIN_SECRET_LENGTH = 32;

// Better Auth's rate limits, per client IP and path, in 1-minute windows.
export const AUTH_RATE_LIMIT_WINDOW_SECONDS = 60;

export const AUTH_RATE_LIMITS = {
  /** Any other auth route (session reads, sign-out, …). */
  default: 60,
  /** Starting a Google sign-in. */
  signIn: 10,
} as const;
