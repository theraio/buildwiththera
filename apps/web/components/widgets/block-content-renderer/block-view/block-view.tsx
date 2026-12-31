import { ConditionalContainer } from "~/components/ui";
import BlockCode from "~/components/widgets/block-content-renderer/block-code";
import BlockDivider from "~/components/widgets/block-content-renderer/block-divider";
import BlockFileLink from "~/components/widgets/block-content-renderer/block-file-link";
import BlockHeading from "~/components/widgets/block-content-renderer/block-heading";
import BlockImage from "~/components/widgets/block-content-renderer/block-image";
import BlockParagraph from "~/components/widgets/block-content-renderer/block-paragraph";
import BlockQuote from "~/components/widgets/block-content-renderer/block-quote";
import BlockTable from "~/components/widgets/block-content-renderer/block-table";
import BlockText from "~/components/widgets/block-content-renderer/block-text";
import { getString } from "~/components/widgets/block-content-renderer/utils";
import type { BlockViewProps } from "./types";

export default function BlockView({ block, resolveFileUrl }: BlockViewProps) {
  const url = getString(block.props?.url);
  const name = getString(block.props?.name);

  switch (block.type) {
    case "paragraph":
      return <BlockParagraph block={block} />;
    case "heading":
      return <BlockHeading block={block} />;
    case "quote":
      return <BlockQuote block={block} />;
    case "codeBlock":
      return <BlockCode block={block} />;
    case "divider":
      return <BlockDivider />;
    case "image":
      return (
        <BlockImage
          url={url}
          caption={getString(block.props?.caption)}
          name={name}
          resolveFileUrl={resolveFileUrl}
        />
      );
    case "file":
      return (
        <ConditionalContainer conditional={url !== ""}>
          <BlockFileLink
            url={url}
            name={name}
            resolveFileUrl={resolveFileUrl}
          />
        </ConditionalContainer>
      );
    case "table":
      return <BlockTable block={block} />;
    default:
      return <BlockText block={block} />;
  }
}
