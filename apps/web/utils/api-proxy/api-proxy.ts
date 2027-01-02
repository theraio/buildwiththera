import { COMMON_ERRORS } from "@thera/contracts/common";
import { FORWARDED_FETCH_MODE_HEADER, joinPath } from "@thera/contracts/routes";
import { API_PROXY } from "./constants";
import { getApiUrl } from "./utils";

/**
 * Copies headers from one request/response to another, skipping connection-level ones.
 * `Set-Cookie` is copied one by one, since joining several into one header would corrupt them.
 *
 * @param source - The headers to copy.
 * @param skipped - Extra header names to drop on top of `API_PROXY.unforwardedHeaders`.
 * @param withCookies - Whether `Set-Cookie` is copied.
 * @returns The forwarded headers.
 */
function getForwardedHeaders(
  source: Headers,
  skipped: readonly string[] = [],
  withCookies = true,
): Headers {
  const headers = new Headers();

  source.forEach((value, name) => {
    if (name === "set-cookie") return;
    if ((API_PROXY.unforwardedHeaders as readonly string[]).includes(name))
      return;
    if (skipped.includes(name)) return;
    headers.set(name, value);
  });
  for (const cookie of withCookies ? source.getSetCookie() : []) {
    headers.append("set-cookie", cookie);
  }

  return headers;
}

/**
 * Gets the client IP to tell the API: the rightmost `X-Forwarded-For` entry, the one the closest
 * proxy (Caddy) added. Entries to its left can be forged by the client.
 *
 * @param headers - The incoming request's headers.
 * @returns The IP, or `null` without the header.
 */
export function getClientIp(headers: Headers): string | null {
  const entries = headers.get("x-forwarded-for")?.split(",");

  return entries?.at(-1)?.trim() || null;
}

/**
 * Wraps a request body so it errors once it carries more than `maxBytes`, for bodies without a
 * `Content-Length` (chunked), without ever holding more than one chunk in memory.
 *
 * @param body - The incoming request's body stream.
 * @param maxBytes - The most bytes the body may carry.
 * @param onExceeded - Called when the limit is hit, before the stream errors.
 * @returns The limited stream.
 */
function limitBody(
  body: ReadableStream<Uint8Array>,
  maxBytes: number,
  onExceeded: () => void,
): ReadableStream<Uint8Array> {
  let received = 0;

  return body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        received += chunk.byteLength;
        if (received > maxBytes) {
          onExceeded();
          controller.error(new Error(COMMON_ERRORS.payloadTooLarge));
          return;
        }
        controller.enqueue(chunk);
      },
    }),
  );
}

/**
 * Builds a route handler that forwards `proxyPath/*` on this origin to the API's `apiPath/*`
 * (e.g. `/api/trpc/auth/me` to `/trpc/auth/me`), so the browser only ever talks to this origin:
 * no CORS, and the session cookie the API sets stays first-party. Cookies go in with the request,
 * and `Set-Cookie` and redirects come back out with the response.
 *
 * @param proxyPath - Where this app serves the proxy, e.g. `/api/trpc`.
 * @param apiPath - Where the API serves the same routes, e.g. `/trpc`.
 * @param maxBodyBytes - Largest request body forwarded; a route that takes big inputs (page
 * content) raises it, in step with the API's own limit for that path.
 * @param withCookies - `false` for routes that never use the session (bearer-token or public ones),
 * so neither `Cookie` nor `Set-Cookie` crosses the proxy.
 * @returns The handler, for both `GET` and `POST`.
 */
export function createApiProxy(
  proxyPath: string,
  apiPath: string,
  maxBodyBytes: number = API_PROXY.maxBodyBytes,
  withCookies = true,
): (request: Request) => Promise<Response> {
  return async (request) => {
    const { pathname, search } = new URL(request.url);
    const hasBody =
      request.method !== "GET" && request.method !== "HEAD" && !!request.body;

    // Reject early, before reading anything, when the client declares too big a body.
    if (
      hasBody &&
      Number(request.headers.get("content-length")) > maxBodyBytes
    ) {
      return Response.json(
        { error: COMMON_ERRORS.payloadTooLarge },
        { status: 413 },
      );
    }

    const headers = getForwardedHeaders(request.headers, [
      ...API_PROXY.clientForwardingHeaders,
      ...(withCookies ? [] : ["cookie"]),
    ]);
    const clientIp = getClientIp(request.headers);
    if (clientIp) headers.set("x-forwarded-for", clientIp);
    const fetchMode = request.headers.get("sec-fetch-mode");
    if (fetchMode) headers.set(FORWARDED_FETCH_MODE_HEADER, fetchMode);

    // Outside the try: a missing `API_URL` is a misconfiguration, so it fails loudly.
    const url = `${joinPath(getApiUrl(apiPath), pathname.slice(proxyPath.length))}${search}`;
    let exceeded = false;
    // `duplex` is what Node's fetch requires to send a stream; the DOM types don't know it yet.
    const init: RequestInit & { duplex: "half" } = {
      method: request.method,
      headers,
      // Streamed, never buffered: the public web container can't be made to hold a huge body.
      body: hasBody
        ? limitBody(request.body!, maxBodyBytes, () => (exceeded = true))
        : undefined,
      duplex: "half",
      cache: "no-store",
      redirect: "manual",
    };

    try {
      const response = await fetch(url, init);

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: getForwardedHeaders(response.headers, [], withCookies),
      });
    } catch (error) {
      if (exceeded) {
        return Response.json(
          { error: COMMON_ERRORS.payloadTooLarge },
          { status: 413 },
        );
      }
      console.error("API proxy failed:", error);
      return Response.json(
        { error: COMMON_ERRORS.badGateway },
        { status: 502 },
      );
    }
  };
}
