import BlockList from "./block-list";
import type { BlockContentRendererProps } from "./types";

export default function BlockContentRenderer({
  blocks,
  resolveFileUrl,
  "aria-label": ariaLabel,
}: BlockContentRendererProps) {
  // `ph-no-capture`: PostHog never records the client's content (it's also off on /c/**).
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
