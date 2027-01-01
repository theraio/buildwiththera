/**
 * Whether a string is an absolute http(s) URL, the only kind safe to render as a link.
 *
 * @param value - The string to check.
 * @returns `true` for `http:` and `https:` URLs; `false` for anything else, including unparsable text.
 */
export function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}
