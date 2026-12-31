"use client";

import { type PartialBlock } from "@blocknote/core";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/shadcn";
import "@blocknote/shadcn/style.css";
import { useTheme } from "next-themes";
import { useId } from "react";
import "./theme.css";
import type { RichTextEditorProps } from "./types";

export default function RichTextEditor({
  initialContent,
  onContentChange,
  readOnly = false,
  uploadFile,
  resolveFileUrl,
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
        // Editing only: a rich-text area is multi-line, which a bare contenteditable doesn't
        // announce, and the hint is about leaving it. Neither applies to a read-only document.
        ...(readOnly
          ? {}
          : { "aria-multiline": "true", "aria-describedby": hintId }),
      },
    },
  });

  return (
    <>
      {/* BlockNote's own Esc shortcut blurs the editor (unless a menu is open). */}
      {!readOnly && (
        <p id={hintId} className="sr-only">
          Press Esc to leave the editor
        </p>
      )}
      {/* `ph-no-capture`: PostHog never records or autocaptures client content. */}
      <BlockNoteView
        editor={editor}
        theme={resolvedTheme === "dark" ? "dark" : "light"}
        className="thera-editor ph-no-capture"
        editable={!readOnly}
        onChange={() => onContentChange?.(editor.document)}
      />
    </>
  );
}
