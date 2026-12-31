import { ConditionalContainer } from "~/components/ui";
import BlockList from "~/components/widgets/block-content-renderer/block-list";
import { hasChildren } from "~/components/widgets/block-content-renderer/utils";
import type { BlockChildrenProps } from "./types";

export default function BlockChildren({
  block,
  resolveFileUrl,
}: BlockChildrenProps) {
  return (
    <ConditionalContainer conditional={hasChildren(block)}>
      <BlockList
        blocks={Array.isArray(block.children) ? block.children : []}
        resolveFileUrl={resolveFileUrl}
      />
    </ConditionalContainer>
  );
}
