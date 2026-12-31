/** The only link schemes shown as links. Everything else (`javascript:`, `data:`, ...) is dropped. */
export const SAFE_LINK_PROTOCOLS: readonly string[] = [
  "http:",
  "https:",
  "mailto:",
];

/** The only schemes an image may load from directly (a `thera-file:` URL is resolved first). */
export const SAFE_MEDIA_PROTOCOLS: readonly string[] = ["http:", "https:"];

/** The page's own title is the h1, so BlockNote's heading 1 to 3 become h2 to h4. */
export const HEADING_TAGS = ["h2", "h3", "h4"] as const;
