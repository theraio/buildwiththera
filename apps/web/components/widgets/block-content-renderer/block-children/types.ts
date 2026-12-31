import type {
  Block,
  BlockContentRendererProps,
} from "~/components/widgets/block-content-renderer/types";

export interface BlockChildrenProps {
  block: Block;
  resolveFileUrl?: BlockContentRendererProps["resolveFileUrl"];
}
