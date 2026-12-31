import type {
  Block,
  BlockContentRendererProps,
} from "~/components/widgets/block-content-renderer/types";

export interface BlockSingleProps {
  block: Block;
  resolveFileUrl?: BlockContentRendererProps["resolveFileUrl"];
}
