"use client";

import { FILE_URL_SCHEME } from "@thera/contracts/files";
import { useEffect, useState } from "react";
import { getSafeMediaUrl } from "../utils";
import type { BlockImageProps } from "./types";

export default function BlockImage({
  url,
  caption,
  name,
  resolveFileUrl,
}: BlockImageProps) {
  const [resolved, setResolved] = useState<string | null>(null);
  const isUpload = url.startsWith(FILE_URL_SCHEME);

  useEffect(() => {
    if (!isUpload || !resolveFileUrl) return;
    let cancelled = false;
    resolveFileUrl(url).then(
      (next) => !cancelled && setResolved(next),
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [isUpload, resolveFileUrl, url]);

  const src = isUpload ? getSafeMediaUrl(resolved) : getSafeMediaUrl(url);
  if (!src) return null;

  return (
    <figure className="flex flex-col gap-2">
      {/* Alt is the caption, else the file name, else empty (decorative). */}
      {/* eslint-disable-next-line @next/next/no-img-element -- presigned S3 links change every few minutes */}
      <img
        src={src}
        alt={caption || name}
        className="h-auto max-w-full rounded-lg"
      />
      {/* aria-hidden: the caption is already the image's alt text. */}
      {caption && (
        <figcaption aria-hidden className="text-xs text-muted-foreground">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
