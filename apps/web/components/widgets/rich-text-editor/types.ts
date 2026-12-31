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
  /** Names the editing area for assistive tech. */
  "aria-label": string;
}
