import { ConditionalContainer } from "~/components/ui";
import { getPlainText } from "~/components/widgets/block-content-renderer/utils";
import type { BlockTextProps } from "./types";

export default function BlockText({ block }: BlockTextProps) {
  const text = getPlainText(block.content);

  return (
    <ConditionalContainer conditional={text !== ""}>
      <p className="whitespace-pre-wrap">{text}</p>
    </ConditionalContainer>
  );
}
