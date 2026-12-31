import { ConditionalContainer } from "~/components/ui";
import InlineLink from "~/components/widgets/block-content-renderer/inline-link";
import InlineText from "~/components/widgets/block-content-renderer/inline-text";
import { getInlineRun } from "~/components/widgets/block-content-renderer/utils";
import type { InlineRunProps } from "./types";

export default function InlineRun({ run }: InlineRunProps) {
  const { kind, text, href, content, styles } = getInlineRun(run);

  return (
    <>
      <ConditionalContainer conditional={kind === "link"}>
        <InlineLink href={href} content={content} />
      </ConditionalContainer>
      <ConditionalContainer conditional={kind === "text"}>
        <InlineText text={text} styles={styles} />
      </ConditionalContainer>
    </>
  );
}
