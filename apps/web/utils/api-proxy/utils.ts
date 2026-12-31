import { joinPath } from "@thera/contracts/routes";

/**
 * Gets the URL of one of the API's paths from `API_URL`. Server-only: the browser goes through
 * the same-origin proxies (`/api/trpc`, `/api/auth`) instead, so `API_URL` is never exposed to it.
 *
 * @param path - The API path, e.g. `/trpc`.
 * @returns The URL, e.g. `http://api:3001/trpc`.
 * @throws If `API_URL` is not set.
 */
export function getApiUrl(path: string): string {
  const apiUrl = process.env.API_URL;

  if (!apiUrl) {
    throw new Error("API_URL is not set — see .env.example");
  }

  return joinPath(apiUrl, path);
}
