import type { BlockContentRendererProps } from "~/components/widgets/block-content-renderer/types";

export interface BlockListProps {
  blocks: BlockContentRendererProps["blocks"];
  resolveFileUrl?: BlockContentRendererProps["resolveFileUrl"];
}
