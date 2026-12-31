import { ConditionalContainer } from "~/components/ui";
import BlockListGroup from "~/components/widgets/block-content-renderer/block-list-group";
import BlockSingle from "~/components/widgets/block-content-renderer/block-single";
import type { BlockGroupProps } from "./types";

export default function BlockGroup({ group, resolveFileUrl }: BlockGroupProps) {
  const { list, blocks } = group;

  return (
    <>
      <ConditionalContainer conditional={list === null}>
        <BlockSingle block={blocks[0]} resolveFileUrl={resolveFileUrl} />
      </ConditionalContainer>
      <ConditionalContainer conditional={list !== null}>
        <BlockListGroup
          list={list}
          blocks={blocks}
          resolveFileUrl={resolveFileUrl}
        />
      </ConditionalContainer>
    </>
  );
}
