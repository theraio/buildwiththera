"use client";

import Image from "next/image";
import { ConditionalContainer } from "~/components/ui";
import { useMediaUrl } from "~/components/widgets/block-content-renderer/use-media-url";
import type { BlockImageProps } from "./types";

export default function BlockImage({
  url,
  caption,
  name,
  resolveFileUrl,
}: BlockImageProps) {
  const src = useMediaUrl(url, resolveFileUrl);

  return (
    <ConditionalContainer conditional={src !== null}>
      <figure className="flex flex-col gap-2">
        <Image
          src={src ?? ""}
          alt={caption || name}
          width={0}
          height={0}
          sizes="100vw"
          unoptimized
          className="h-auto w-auto max-w-full rounded-lg"
        />
        <ConditionalContainer conditional={Boolean(caption)}>
          <figcaption aria-hidden className="text-xs text-muted-foreground">
            {caption}
          </figcaption>
        </ConditionalContainer>
      </figure>
    </ConditionalContainer>
  );
}
