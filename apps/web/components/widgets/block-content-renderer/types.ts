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
