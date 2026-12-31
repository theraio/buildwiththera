import { ConditionalContainer } from "~/components/ui";
import BlockListItem from "~/components/widgets/block-content-renderer/block-list-item";
import { BULLET_LIST_CLASS_NAME, CHECK_LIST_CLASS_NAME } from "./constants";
import type { BlockListGroupProps } from "./types";

export default function BlockListGroup({
  list,
  blocks,
  resolveFileUrl,
}: BlockListGroupProps) {
  const isChecklist = list === "check";
  const items = blocks.map((block, index) => (
    <BlockListItem
      key={index}
      block={block}
      isChecklist={isChecklist}
      resolveFileUrl={resolveFileUrl}
    />
  ));

  return (
    <>
      <ConditionalContainer conditional={list === "numbered"}>
        <ol className="list-decimal pl-6">{items}</ol>
      </ConditionalContainer>
      <ConditionalContainer conditional={list === "bullet" || isChecklist}>
        <ul
          role="list"
          className={
            isChecklist ? CHECK_LIST_CLASS_NAME : BULLET_LIST_CLASS_NAME
          }
        >
          {items}
        </ul>
      </ConditionalContainer>
    </>
  );
}
