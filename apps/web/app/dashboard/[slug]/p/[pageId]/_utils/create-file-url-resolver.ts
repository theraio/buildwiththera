import { FILE_URL_SCHEME, FILE_URL_TTL_SECONDS } from "@thera/contracts/files";

/** Reuse a presigned link only while it has at least this long left. */
const REUSE_MARGIN_MS = 60 * 1000;

/**
 * Builds the function BlockNote calls to turn a block's file URL into one the browser can load.
 * `thera-file:<id>` becomes a presigned link; any other URL (an image embedded from the web)
 * passes through. Links are cached per id until shortly before they expire, since one render
 * can ask for the same file many times.
 *
 * @param fetchUrl - Gets a fresh presigned link for a file id.
 * @param now - The clock, in ms; replaceable in specs.
 * @returns The resolver.
 */
export function createFileUrlResolver(
  fetchUrl: (id: string) => Promise<string>,
  now: () => number = Date.now,
): (url: string) => Promise<string> {
  const cache = new Map<string, { url: Promise<string>; expiresAt: number }>();

  return async (url) => {
    if (!url.startsWith(FILE_URL_SCHEME)) return url;

    const id = url.slice(FILE_URL_SCHEME.length);
    const cached = cache.get(id);
    if (cached && cached.expiresAt - REUSE_MARGIN_MS > now()) {
      return cached.url;
    }

    const resolved = fetchUrl(id);
    cache.set(id, {
      url: resolved,
      expiresAt: now() + FILE_URL_TTL_SECONDS * 1000,
    });
    // A failed lookup mustn't be remembered.
    resolved.catch(() => cache.delete(id));
    return resolved;
  };
}
