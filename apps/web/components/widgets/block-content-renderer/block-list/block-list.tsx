import BlockGroup from "~/components/widgets/block-content-renderer/block-group";
import { groupBlocks } from "~/components/widgets/block-content-renderer/utils";
import type { BlockListProps } from "./types";

export default function BlockList({ blocks, resolveFileUrl }: BlockListProps) {
  return (
    <div className="flex flex-col gap-3">
      {groupBlocks(blocks).map((group, index) => (
        <BlockGroup key={index} group={group} resolveFileUrl={resolveFileUrl} />
      ))}
    </div>
  );
}
