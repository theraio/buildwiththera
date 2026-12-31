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
