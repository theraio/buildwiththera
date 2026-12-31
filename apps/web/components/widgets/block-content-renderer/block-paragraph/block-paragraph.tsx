import InlineContent from "~/components/widgets/block-content-renderer/inline-content";
import type { BlockParagraphProps } from "./types";

export default function BlockParagraph({ block }: BlockParagraphProps) {
  return (
    <p className="whitespace-pre-wrap">
      <InlineContent content={block.content} />
    </p>
  );
}
