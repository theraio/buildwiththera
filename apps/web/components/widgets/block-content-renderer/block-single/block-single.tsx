import { ConditionalContainer } from "~/components/ui";
import BlockChildren from "~/components/widgets/block-content-renderer/block-children";
import BlockView from "~/components/widgets/block-content-renderer/block-view";
import { hasChildren } from "~/components/widgets/block-content-renderer/utils";
import type { BlockSingleProps } from "./types";

export default function BlockSingle({
  block,
  resolveFileUrl,
}: BlockSingleProps) {
  return (
    <div className="flex flex-col gap-3 empty:hidden">
      <BlockView block={block} resolveFileUrl={resolveFileUrl} />
      <ConditionalContainer conditional={hasChildren(block)}>
        <div className="pl-6">
          <BlockChildren block={block} resolveFileUrl={resolveFileUrl} />
        </div>
      </ConditionalContainer>
    </div>
  );
}
