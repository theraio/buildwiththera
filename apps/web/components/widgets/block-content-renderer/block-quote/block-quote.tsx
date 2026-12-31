import InlineContent from "~/components/widgets/block-content-renderer/inline-content";
import type { BlockQuoteProps } from "./types";

export default function BlockQuote({ block }: BlockQuoteProps) {
  return (
    <blockquote className="border-l-2 border-border pl-4 text-muted-foreground">
      <InlineContent content={block.content} />
    </blockquote>
  );
}
