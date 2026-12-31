import type {
  Block,
  BlockContentRendererProps,
} from "~/components/widgets/block-content-renderer/types";

export interface BlockListItemProps {
  block: Block;
  isChecklist: boolean;
  resolveFileUrl?: BlockContentRendererProps["resolveFileUrl"];
}
