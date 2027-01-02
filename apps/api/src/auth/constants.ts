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

// Web pages the authorization flow sends the owner to.
export const OAUTH_LOGIN_PAGE = "/login";
export const OAUTH_CONSENT_PAGE = "/consent";

// Better Auth's OAuth provider endpoints, under `API_PATHS.auth`.
export const OAUTH_REGISTER_PATH = "/oauth2/register";
// Where a browser grants (or starts, or resumes) an authorization: owner sessions only.
export const OAUTH_GRANT_PATHS: ReadonlySet<string> = new Set([
  "/oauth2/authorize",
  "/oauth2/consent",
  "/oauth2/continue",
]);
// The `jwt` plugin's session-to-JWT endpoint; nothing here uses it.
export const JWT_TOKEN_PATH = "/token";

// Dynamic client registration is open (claude.ai sends no credentials), so the only redirect a
// client may register is the connector's own callback.
export const OAUTH_ALLOWED_REDIRECT_URIS: readonly string[] = [
  "https://claude.ai/api/mcp/auth_callback",
];

// The web origin, when `BETTER_AUTH_URL` is unset (dev only): the MCP resource needs a URL.
export const DEV_AUTH_ORIGIN = "http://localhost:3000";

// Fields an anonymous registration may not set: they add redirects, callbacks or keys beyond the callback.
export const OAUTH_FORBIDDEN_REGISTER_FIELDS: readonly string[] = [
  "post_logout_redirect_uris",
  "backchannel_logout_uri",
  "jwks",
  "jwks_uri",
];

// How a registered client may authenticate at the token endpoint. claude.ai registers as a
// confidential client (`client_secret_post`); `private_key_jwt` stays out, since it needs client keys.
export const OAUTH_ALLOWED_TOKEN_AUTH_METHODS: readonly string[] = [
  "none",
  "client_secret_post",
  "client_secret_basic",
];
