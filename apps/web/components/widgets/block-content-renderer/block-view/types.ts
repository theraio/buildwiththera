import type {
  BlockContentRendererProps,
  Block,
} from "~/components/widgets/block-content-renderer/types";

export interface BlockViewProps {
  block: Block;
  resolveFileUrl?: BlockContentRendererProps["resolveFileUrl"];
}
