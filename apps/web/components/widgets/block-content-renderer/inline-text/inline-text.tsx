import { ConditionalContainer } from "~/components/ui";
import {
  INLINE_CODE_CLASS_NAME,
  INLINE_STYLE_TAGS,
} from "~/components/widgets/block-content-renderer/constants";
import type { InlineTextProps } from "./types";

export default function InlineText({ text, styles }: InlineTextProps) {
  const [style, ...inner] = styles;
  const Tag = INLINE_STYLE_TAGS[style ?? "code"];

  return (
    <>
      <ConditionalContainer conditional={style === undefined}>
        {text}
      </ConditionalContainer>
      <ConditionalContainer conditional={style !== undefined}>
        <Tag className={style === "code" ? INLINE_CODE_CLASS_NAME : undefined}>
          <InlineText text={text} styles={inner} />
        </Tag>
      </ConditionalContainer>
    </>
  );
}
