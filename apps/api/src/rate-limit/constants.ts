export const RATE_LIMIT_WINDOW_MS = 60 * 1000;

// Requests allowed per window (1 minute).
export const RATE_LIMITS = {
  /** Any procedure, per client IP. */
  requestsPerIp: 60,
} as const;
