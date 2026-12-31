import { FILE_URL_SCHEME } from "@thera/contracts/files";
import { useEffect, useState } from "react";
import type { BlockContentRendererProps } from "./types";
import { getSafeMediaUrl } from "./utils";

/**
 * Gets the URL an image or file block can load: a plain http(s) URL as it is, an uploaded file's
 * `thera-file:` URL once `resolveFileUrl` has turned it into a fresh link.
 *
 * @param url - The URL the block stores.
 * @param resolveFileUrl - Resolves an uploaded file's URL.
 * @returns The URL to load, or `null` until it is ready, or when it is not http(s).
 */
export function useMediaUrl(
  url: string,
  resolveFileUrl: BlockContentRendererProps["resolveFileUrl"],
): string | null {
  const [resolved, setResolved] = useState<{
    url: string;
    link: string;
  } | null>(null);
  const isUpload = url.startsWith(FILE_URL_SCHEME);

  useEffect(() => {
    if (!isUpload || !resolveFileUrl) return;
    let cancelled = false;
    resolveFileUrl(url).then(
      (link) => !cancelled && setResolved({ url, link }),
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [isUpload, resolveFileUrl, url]);

  const link = resolved?.url === url ? resolved.link : null;

  return getSafeMediaUrl(isUpload ? link : url);
}
