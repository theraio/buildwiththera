export interface RichTextEditorProps {
  /** The blocks to start from (BlockNote's document). Read once, on mount; an empty list starts blank. */
  initialContent: unknown[];
  /** Called with the whole document after every edit. Not needed when `readOnly`. */
  onContentChange?: (content: unknown[]) => void;
  /** Shows the document without letting anyone change it (the client portal). */
  readOnly?: boolean;
  /** Stores a file the user dropped, pasted or picked; resolves to the URL kept in the block. */
  uploadFile?: (file: File) => Promise<string>;
  /** Turns a URL kept in a block into one the browser can load (e.g. a fresh presigned link). */
  resolveFileUrl?: (url: string) => Promise<string>;
  /** Rings the whole area while it has focus. Off where the caret already shows it (e.g. a task description). */
  focusOutline?: boolean;
  /** Text starts at the container's edge; the drag handles hang in the space to its left. */
  flush?: boolean;
  /** Drops the drag-handle gutter, for tight spaces like a comment box. */
  compact?: boolean;
  /** Names the editing area for assistive tech. */
  "aria-label": string;
}
