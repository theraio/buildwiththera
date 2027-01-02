import { FORWARDED_FETCH_MODE_HEADER } from "@thera/contracts/routes";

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
    FORWARDED_FETCH_MODE_HEADER,
    "x-forwarded-for",
    "x-forwarded-host",
    "x-forwarded-proto",
    "x-real-ip",
  ],
  // Largest request body a proxy forwards unless its route asks for more; mirrors the API's own
  // default limit.
  maxBodyBytes: 64 * 1024,
} as const;
