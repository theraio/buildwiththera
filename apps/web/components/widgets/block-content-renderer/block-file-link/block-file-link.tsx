"use client";

import { FILE_URL_SCHEME } from "@thera/contracts/files";
import { useEffect, useState } from "react";
import { getSafeMediaUrl } from "../utils";
import type { BlockFileLinkProps } from "./types";

export default function BlockFileLink({
  url,
  name,
  resolveFileUrl,
}: BlockFileLinkProps) {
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

  const href = isUpload ? getSafeMediaUrl(resolved) : getSafeMediaUrl(url);
  const label = name || "File";

  // Until the link is ready (or if it never is), the name is shown as plain text.
  return href ? (
    <a
      href={href}
      rel="noopener noreferrer"
      target="_blank"
      className="inline-flex w-fit rounded-md border border-border px-3 py-1.5 text-sm underline-offset-4 hover:underline"
    >
      Download {label}
    </a>
  ) : (
    <span className="text-sm text-muted-foreground">{label}</span>
  );
}
