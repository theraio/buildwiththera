"use client";

import { type PartialBlock } from "@blocknote/core";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import "@blocknote/shadcn/style.css";
import { useTheme } from "next-themes";
import { useId } from "react";
import { ConditionalContainer } from "~/components/ui";
import "./theme.css";
import type { RichTextEditorProps } from "./types";

export default function RichTextEditor({
  initialContent,
  onContentChange,
  readOnly = false,
  uploadFile,
  resolveFileUrl,
  focusOutline = true,
  flush = false,
  compact = false,
  "aria-label": ariaLabel,
}: RichTextEditorProps) {
  const { resolvedTheme } = useTheme();
  const hintId = useId();
  const editor = useCreateBlockNote({
    // BlockNote refuses an empty list; without one it starts with a blank paragraph.
    initialContent:
      initialContent.length > 0
        ? (initialContent as PartialBlock[])
        : undefined,
    uploadFile,
    resolveFileUrl,
    domAttributes: {
      editor: {
        "aria-label": ariaLabel,
        ...(readOnly
          ? {}
          : { "aria-multiline": "true", "aria-describedby": hintId }),
      },
    },
  });

  function handleChange() {
    onContentChange?.(editor.document);
  }

  return (
    <>
      <ConditionalContainer conditional={!readOnly}>
        <p id={hintId} className="sr-only">
          Press Esc to leave the editor
        </p>
      </ConditionalContainer>
      <BlockNoteView
        editor={editor}
        theme={resolvedTheme === "dark" ? "dark" : "light"}
        className="thera-editor ph-no-capture"
        editable={!readOnly}
        sideMenu={!compact}
        data-focus-outline={focusOutline}
        data-flush={flush || compact || undefined}
        data-compact={compact || undefined}
        onChange={handleChange}
      />
    </>
  );
}
