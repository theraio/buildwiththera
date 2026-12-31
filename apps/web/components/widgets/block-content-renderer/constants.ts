import type { ListKind } from "./types";

export const SAFE_LINK_PROTOCOLS: readonly string[] = [
  "http:",
  "https:",
  "mailto:",
];

export const SAFE_MEDIA_PROTOCOLS: readonly string[] = ["http:", "https:"];

/** The page's own title is the h1, so BlockNote's heading 1 to 3 become h2 to h4. */
export const HEADING_TAGS = ["h2", "h3", "h4"] as const;

export const HEADING_CLASS_NAMES = [
  "text-2xl font-semibold",
  "text-xl font-semibold",
  "text-lg font-semibold",
] as const;

export const LIST_KINDS: Record<string, ListKind> = {
  bulletListItem: "bullet",
  numberedListItem: "numbered",
  checkListItem: "check",
};

/** Outermost first: bold wraps italic wraps underline wraps strike wraps code. */
export const INLINE_STYLE_TAGS = {
  bold: "strong",
  italic: "em",
  underline: "u",
  strike: "s",
  code: "code",
} as const;

export const INLINE_CODE_CLASS_NAME =
  "rounded-sm bg-muted px-1 font-mono text-[0.9em]";
