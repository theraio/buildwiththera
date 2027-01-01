"use client";

import { useEffect, useState } from "react";
import { ConditionalContainer } from "~/components/ui";
import {
  LazyRichTextEditor,
  markdownToBlocks,
} from "~/components/widgets/rich-text-editor";
import type { CommentBodyProps } from "./types";

export default function CommentBody({ markdown }: CommentBodyProps) {
  const [blocks, setBlocks] = useState<unknown[]>();

  useEffect(() => {
    let current = true;
    void markdownToBlocks(markdown).then((parsed) => {
      if (current) setBlocks(parsed);
    });
    return () => {
      current = false;
    };
  }, [markdown]);

  return (
    <>
      {/* The raw text shows until the formatted version is ready. */}
      <ConditionalContainer conditional={!blocks}>
        <p className="text-sm whitespace-pre-wrap text-foreground">
          {markdown}
        </p>
      </ConditionalContainer>
      <ConditionalContainer conditional={Boolean(blocks)}>
        <div className="text-sm">
          <LazyRichTextEditor
            key={markdown}
            initialContent={blocks ?? []}
            readOnly
            compact
            focusOutline={false}
            aria-label="Comment"
          />
        </div>
      </ConditionalContainer>
    </>
  );
}
