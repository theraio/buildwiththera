import {
  INLINE_STYLE_TAGS,
  LIST_KINDS,
  SAFE_LINK_PROTOCOLS,
  SAFE_MEDIA_PROTOCOLS,
} from "./constants";
import type {
  Block,
  BlockGroupData,
  BlockTableData,
  InlineRunData,
  InlineStyle,
} from "./types";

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

/**
 * Reads a stored value as text.
 *
 * @param value - A block's prop (untrusted).
 * @returns The value when it is a string, else `""`.
 */
export function getString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/**
 * Splits blocks into runs: each consecutive stretch of the same list type becomes one group (so it
 * renders as one real list), and every other block is its own group.
 *
 * @param blocks - The stored blocks.
 * @returns The groups, in order.
 */
export function groupBlocks(blocks: unknown[]): BlockGroupData[] {
  const groups: BlockGroupData[] = [];

  for (const block of blocks) {
    if (!isBlock(block)) continue;
    const list = Object.hasOwn(LIST_KINDS, block.type)
      ? LIST_KINDS[block.type]
      : null;
    const last = groups.at(-1);
    if (list && last?.list === list) last.blocks.push(block);
    else groups.push({ list, blocks: [block] });
  }
  return groups;
}

/**
 * Tells whether a block has blocks nested under it (nested lists, indented text).
 *
 * @param block - The stored block.
 * @returns Whether `children` is a non-empty list.
 */
export function hasChildren(block: Block): boolean {
  return Array.isArray(block.children) && block.children.length > 0;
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
  return [node.content, node.rows, node.cells]
    .map(getPlainText)
    .join(" ")
    .trim();
}

/**
 * Reads a table block's content, which is untrusted.
 *
 * @param content - A table block's `content`.
 * @returns The number of header rows and each row's cells; a cell is its inline content, whether
 *   stored bare or as `{ type: "tableCell", content }`.
 */
export function getTable(content: unknown): BlockTableData {
  const table = (
    typeof content === "object" && content !== null ? content : {}
  ) as { headerRows?: unknown; rows?: unknown };
  const rows: unknown[] = Array.isArray(table.rows) ? table.rows : [];

  return {
    headerRows: typeof table.headerRows === "number" ? table.headerRows : 0,
    rows: rows.map((row) => {
      const cells = (row as { cells?: unknown } | null)?.cells;
      return (Array.isArray(cells) ? cells : []).map(
        (cell) => (cell as { content?: unknown } | null)?.content ?? cell,
      );
    }),
  };
}

/**
 * Reads a heading's level, clamped to the 1 to 3 BlockNote has.
 *
 * @param level - The heading's `level` prop (untrusted).
 * @returns 1, 2 or 3.
 */
export function getHeadingLevel(level: unknown): 1 | 2 | 3 {
  return Math.min(Math.max(Number(level) || 1, 1), 3) as 1 | 2 | 3;
}

/**
 * Lists the styles a text run carries, in the order they wrap the text.
 *
 * @param styles - The run's `styles` (untrusted).
 * @returns The styles that are on, outermost first.
 */
export function getActiveStyles(styles: unknown): InlineStyle[] {
  if (typeof styles !== "object" || styles === null) return [];
  const flags = styles as Record<string, unknown>;

  return (Object.keys(INLINE_STYLE_TAGS) as InlineStyle[]).filter(
    (style) => flags[style],
  );
}

/**
 * Reads one run of inline content, which is untrusted.
 *
 * @param run - An entry of a block's inline `content`.
 * @returns What kind of run it is and what it carries; `kind` is `"none"` for anything unknown.
 */
export function getInlineRun(run: unknown): InlineRunData {
  const item = (typeof run === "object" && run !== null ? run : {}) as Record<
    string,
    unknown
  >;
  const text = getString(item.text);
  let kind: InlineRunData["kind"] = "none";
  if (item.type === "link") kind = "link";
  else if (typeof item.text === "string") kind = "text";

  return {
    kind,
    text,
    href: getSafeHref(item.href),
    content: item.content,
    styles: getActiveStyles(item.styles),
  };
}
