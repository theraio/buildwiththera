"use client";

import { ConditionalContainer } from "~/components/ui";
import { useMediaUrl } from "~/components/widgets/block-content-renderer/use-media-url";
import type { BlockFileLinkProps } from "./types";

export default function BlockFileLink({
  url,
  name,
  resolveFileUrl,
}: BlockFileLinkProps) {
  const href = useMediaUrl(url, resolveFileUrl);
  const label = name || "File";

  return (
    <>
      <ConditionalContainer conditional={href !== null}>
        <a
          href={href ?? undefined}
          rel="noopener noreferrer"
          target="_blank"
          className="inline-flex w-fit rounded-md border border-border px-3 py-1.5 text-sm underline-offset-4 hover:underline"
        >
          Download {label}
        </a>
      </ConditionalContainer>
      <ConditionalContainer conditional={href === null}>
        <span className="text-sm text-muted-foreground">{label}</span>
      </ConditionalContainer>
    </>
  );
}
