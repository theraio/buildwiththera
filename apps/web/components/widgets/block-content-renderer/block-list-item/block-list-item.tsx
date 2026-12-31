import { ConditionalContainer } from "~/components/ui";
import BlockChildren from "~/components/widgets/block-content-renderer/block-children";
import BlockCheckbox from "~/components/widgets/block-content-renderer/block-checkbox";
import InlineContent from "~/components/widgets/block-content-renderer/inline-content";
import type { BlockListItemProps } from "./types";

export default function BlockListItem({
  block,
  isChecklist,
  resolveFileUrl,
}: BlockListItemProps) {
  return (
    <li className="flex flex-col gap-1">
      <span className="whitespace-pre-wrap">
        <ConditionalContainer conditional={isChecklist}>
          <BlockCheckbox checked={block.props?.checked === true} />
        </ConditionalContainer>
        <InlineContent content={block.content} />
      </span>
      <BlockChildren block={block} resolveFileUrl={resolveFileUrl} />
    </li>
  );
}
