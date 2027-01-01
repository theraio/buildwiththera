import type { PartialBlock } from "@blocknote/core";

/**
 * Turns a page's blocks into Markdown. Lossy: what Markdown can't express (colors, alignment,
 * column layouts) is flattened. File blocks keep the URL stored in them.
 *
 * @param blocks - The page's content (BlockNote's document).
 * @returns The Markdown text.
 */
export async function blocksToMarkdown(blocks: unknown[]): Promise<string> {
  // Loaded on demand: exporting is rare, and this keeps BlockNote out of the page's first bundle.
  const { BlockNoteEditor } = await import("@blocknote/core");
  return BlockNoteEditor.create().blocksToMarkdownLossy(
    blocks as PartialBlock[],
  );
}

/**
 * Turns Markdown into blocks the editor can show, e.g. a comment read back. Lossy the other way
 * round: HTML in the Markdown is dropped.
 *
 * @param markdown - The Markdown text.
 * @returns The blocks (BlockNote's document).
 */
export async function markdownToBlocks(markdown: string): Promise<unknown[]> {
  // Loaded on demand, like `blocksToMarkdown`.
  const { BlockNoteEditor } = await import("@blocknote/core");
  return BlockNoteEditor.create().tryParseMarkdownToBlocks(markdown);
}
