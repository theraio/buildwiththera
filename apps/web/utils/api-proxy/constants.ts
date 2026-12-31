// Hop-by-hop and length/encoding headers describe a single connection, so the proxy lets `fetch`
// set its own instead of copying them across.
export const UNFORWARDED_HEADERS = [
  "connection",
  "content-encoding",
  "content-length",
  "expect",
  "host",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "proxy-connection",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
] as const;

// Whatever the client sends here is untrusted: the proxy drops it and sets `x-forwarded-for` itself.
export const CLIENT_FORWARDING_HEADERS = [
  "forwarded",
  "x-forwarded-for",
  "x-forwarded-host",
  "x-forwarded-proto",
  "x-real-ip",
] as const;

/** Largest request body the proxy forwards (tRPC and auth inputs are small; uploads come later). */
export const MAX_PROXY_BODY_BYTES = 1024 * 1024;
