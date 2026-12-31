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
