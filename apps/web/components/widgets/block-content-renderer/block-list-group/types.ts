import type {
  Block,
  BlockContentRendererProps,
  ListKind,
} from "~/components/widgets/block-content-renderer/types";

export interface BlockListGroupProps {
  list: ListKind | null;
  blocks: Block[];
  resolveFileUrl?: BlockContentRendererProps["resolveFileUrl"];
}
