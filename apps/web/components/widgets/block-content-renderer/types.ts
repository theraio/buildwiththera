export interface BlockContentRendererProps {
  /** The page's BlockNote blocks, as stored (untrusted: anything unknown is shown as plain text). */
  blocks: unknown[];
  /** Turns a URL kept in a block into one the browser can load (e.g. a fresh presigned link). */
  resolveFileUrl?: (url: string) => Promise<string>;
  /** Names the content for assistive tech. */
  "aria-label": string;
}

/** A stored block, as far as the renderer reads it. */
export interface Block {
  type: string;
  props?: Record<string, unknown>;
  content?: unknown;
  children?: unknown;
}

export type ListKind = "bullet" | "numbered" | "check";

/** A run of blocks: one list when `list` is set, else a single block. */
export interface BlockGroupData {
  list: ListKind | null;
  blocks: Block[];
}

export interface BlockTableData {
  headerRows: number;
  rows: unknown[][];
}

export type InlineStyle = "bold" | "italic" | "underline" | "strike" | "code";

/** A run of inline content, as far as the renderer reads it. */
export interface InlineRunData {
  kind: "link" | "text" | "none";
  text: string;
  /** The link's target when it is safe to follow, else `null`. */
  href: string | null;
  content: unknown;
  /** The styles on a text run, outermost first. */
  styles: InlineStyle[];
}
