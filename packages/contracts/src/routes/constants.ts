export const API_PATHS = {
  health: "/health",
  trpc: "/trpc",
  auth: "/api/auth",
} as const;

// The web proxies the API's routes under `/api` (auth is already served there), so the browser
// only ever talks to its own origin.
const PROXY_PREFIX = "/api";

export const PROXY_PATHS = {
  health: `${PROXY_PREFIX}${API_PATHS.health}`,
  trpc: `${PROXY_PREFIX}${API_PATHS.trpc}`,
  auth: API_PATHS.auth,
} as const;
