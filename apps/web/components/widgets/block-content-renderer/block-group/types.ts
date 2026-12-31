import type {
  BlockContentRendererProps,
  BlockGroupData,
} from "~/components/widgets/block-content-renderer/types";

export interface BlockGroupProps {
  group: BlockGroupData;
  resolveFileUrl?: BlockContentRendererProps["resolveFileUrl"];
}
