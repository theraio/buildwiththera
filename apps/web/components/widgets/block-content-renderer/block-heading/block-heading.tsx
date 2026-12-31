import {
  HEADING_CLASS_NAMES,
  HEADING_TAGS,
} from "~/components/widgets/block-content-renderer/constants";
import InlineContent from "~/components/widgets/block-content-renderer/inline-content";
import { getHeadingLevel } from "~/components/widgets/block-content-renderer/utils";
import type { BlockHeadingProps } from "./types";

export default function BlockHeading({ block }: BlockHeadingProps) {
  const index = getHeadingLevel(block.props?.level) - 1;
  const Tag = HEADING_TAGS[index];

  return (
    <Tag className={HEADING_CLASS_NAMES[index]}>
      <InlineContent content={block.content} />
    </Tag>
  );
}
