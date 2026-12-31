import { SAFE_LINK_PROTOCOLS, SAFE_MEDIA_PROTOCOLS } from "./constants";
import type { Block, ListKind } from "./types";

/**
 * Returns a link target only when its scheme is on the allowlist.
 *
 * @param href - The URL a link carries (untrusted).
 * @returns The URL as given, or `null` for a relative, malformed or unsafe one.
 */
export function getSafeHref(href: unknown): string | null {
  return getUrlWithProtocol(href, SAFE_LINK_PROTOCOLS);
}

/**
 * Returns an image or file target only when it is plain http(s).
 *
 * @param url - The URL a block carries (untrusted).
 * @returns The URL as given, or `null`.
 */
export function getSafeMediaUrl(url: unknown): string | null {
  return getUrlWithProtocol(url, SAFE_MEDIA_PROTOCOLS);
}

function getUrlWithProtocol(
  url: unknown,
  protocols: readonly string[],
): string | null {
  if (typeof url !== "string" || !URL.canParse(url)) return null;
  return protocols.includes(new URL(url).protocol) ? url : null;
}

/**
 * Narrows stored JSON to a block: an object with a string `type`.
 *
 * @param value - One entry of the page's content.
 * @returns Whether it can be rendered as a block.
 */
export function isBlock(value: unknown): value is Block {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { type?: unknown }).type === "string"
  );
}

const LIST_KINDS: Record<string, ListKind> = {
  bulletListItem: "bullet",
  numberedListItem: "numbered",
  checkListItem: "check",
};

/**
 * Splits blocks into runs: each consecutive stretch of the same list type becomes one group (so it
 * renders as one real list), and every other block is its own group.
 *
 * @param blocks - The stored blocks.
 * @returns The groups, in order.
 */
export function groupBlocks(
  blocks: unknown[],
): { list: ListKind | null; blocks: Block[] }[] {
  const groups: { list: ListKind | null; blocks: Block[] }[] = [];

  for (const block of blocks) {
    if (!isBlock(block)) continue;
    const list = LIST_KINDS[block.type] ?? null;
    const last = groups.at(-1);
    if (list && last?.list === list) last.blocks.push(block);
    else groups.push({ list, blocks: [block] });
  }
  return groups;
}

/**
 * Gets the text of some inline content (a text run, a link, or a list of them) with no markup.
 *
 * @param content - A block's `content`.
 * @returns The text, `""` for anything that has none.
 */
export function getPlainText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.map(getPlainText).join("");
  if (typeof content !== "object" || content === null) return "";

  const node = content as {
    text?: unknown;
    content?: unknown;
    rows?: unknown;
    cells?: unknown;
  };
  if (typeof node.text === "string") return node.text;
  // Table content and cells, or a link's runs.
  return [node.content, node.rows, node.cells]
    .map(getPlainText)
    .join(" ")
    .trim();
}
