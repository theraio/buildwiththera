import BlockList from "./block-list";
import type { BlockContentRendererProps } from "./types";

export default function BlockContentRenderer({
  blocks,
  resolveFileUrl,
  "aria-label": ariaLabel,
}: BlockContentRendererProps) {
  return (
    <div
      role="region"
      aria-label={ariaLabel}
      className="ph-no-capture text-base leading-relaxed text-foreground"
    >
      <BlockList blocks={blocks} resolveFileUrl={resolveFileUrl} />
    </div>
  );
}
