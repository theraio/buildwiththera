import { ConditionalContainer } from "~/components/ui";
import InlineContent from "~/components/widgets/block-content-renderer/inline-content";
import type { InlineLinkProps } from "./types";

export default function InlineLink({ href, content }: InlineLinkProps) {
  return (
    <>
      <ConditionalContainer conditional={href !== null}>
        <a
          href={href ?? undefined}
          rel="noopener noreferrer"
          target="_blank"
          className="underline underline-offset-4"
        >
          <InlineContent content={content} />
        </a>
      </ConditionalContainer>
      <ConditionalContainer conditional={href === null}>
        <InlineContent content={content} />
      </ConditionalContainer>
    </>
  );
}
