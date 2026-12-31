export const API_PROXY = {
  // Hop-by-hop and length/encoding headers describe a single connection, so the proxy lets `fetch`
  // set its own instead of copying them across.
  unforwardedHeaders: [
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
  ],
  // Whatever the client sends here is untrusted: the proxy drops it and sets `x-forwarded-for` itself.
  clientForwardingHeaders: [
    "forwarded",
    "x-forwarded-for",
    "x-forwarded-host",
    "x-forwarded-proto",
    "x-real-ip",
  ],
  // Largest request body the proxy forwards (tRPC and auth inputs are small; uploads come later).
  maxBodyBytes: 1024 * 1024,
} as const;
