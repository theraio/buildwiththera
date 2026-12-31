"use client";

import dynamic from "next/dynamic";
import type { RichTextEditorProps } from "../types";

// BlockNote needs the DOM and is heavy: load it in the browser only, after the page's own
// controls are interactive.
const RichTextEditor = dynamic(() => import("../rich-text-editor"), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      aria-label="Loading editor"
      className="h-64 animate-pulse rounded-lg bg-muted"
    />
  ),
});

function LazyRichTextEditor(props: RichTextEditorProps) {
  return <RichTextEditor {...props} />;
}

export default LazyRichTextEditor;
