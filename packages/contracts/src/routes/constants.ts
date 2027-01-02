export const API_PATHS = {
  health: "/health",
  trpc: "/trpc",
  auth: "/api/auth",
  upload: "/upload",
  mcp: "/mcp",
} as const;

// The web proxies the API's routes under `/api` (auth is already served there), so the browser
// only ever talks to its own origin.
const PROXY_PREFIX = "/api";

export const PROXY_PATHS = {
  health: `${PROXY_PREFIX}${API_PATHS.health}`,
  trpc: `${PROXY_PREFIX}${API_PATHS.trpc}`,
  auth: API_PATHS.auth,
  upload: `${PROXY_PREFIX}${API_PATHS.upload}`,
  mcp: `${PROXY_PREFIX}${API_PATHS.mcp}`,
} as const;

// OAuth discovery documents served at the root of the web origin (and of the API behind it),
// outside `auth`: the resource or issuer path follows them (RFC 9728, RFC 8414).
export const OAUTH_WELL_KNOWN_PATHS = {
  protectedResource: "/.well-known/oauth-protected-resource",
  authorizationServer: "/.well-known/oauth-authorization-server",
} as const;

// Both the API and the web proxy enforce these, so they must match.
// Largest request body on `API_PATHS.trpc` from a request carrying a session cookie: a page's
// content is up to 1M characters, 3 MB as UTF-8, plus the rest of the input.
export const MAX_TRPC_BODY_BYTES = 4 * 1024 * 1024;

// Most calls in one batched tRPC request.
export const MAX_BATCH_SIZE = 10;

// The browser's `Sec-Fetch-Mode`, passed from the web proxy to the API under this name: the proxy's
// own `fetch` always sends `sec-fetch-mode: cors`, which would make every browser navigation look
// like a script call (Better Auth then answers redirects as JSON instead of a 302).
export const FORWARDED_FETCH_MODE_HEADER = "x-forwarded-sec-fetch-mode";
