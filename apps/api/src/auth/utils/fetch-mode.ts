import { FORWARDED_FETCH_MODE_HEADER } from "@thera/contracts/routes";

/**
 * Restores the browser's `Sec-Fetch-Mode` the web proxy forwarded, since the proxy's own `fetch`
 * replaces it with `cors`. Better Auth reads it to choose between a 302 (a navigation) and a JSON
 * redirect (a script call). Only the web reaches the API, and it drops any client-sent copy.
 *
 * @param request - The request as the API received it.
 * @returns The same request, with `sec-fetch-mode` restored when the proxy forwarded one.
 */
export function withClientFetchMode(request: Request): Request {
  const mode = request.headers.get(FORWARDED_FETCH_MODE_HEADER);
  if (!mode) return request;

  const headers = new Headers(request.headers);
  headers.set("sec-fetch-mode", mode);
  headers.delete(FORWARDED_FETCH_MODE_HEADER);
  return new Request(request, { headers });
}
