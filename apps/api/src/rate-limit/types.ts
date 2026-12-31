export type RateLimitResult = {
  allowed: boolean;
  /** Seconds until the key's window resets. */
  retryAfterSeconds: number;
};

export type RateLimiter = {
  /** Counts one request for `key` and says whether it's within `limit` for the current window. */
  consume: (key: string, limit: number) => RateLimitResult;
};
