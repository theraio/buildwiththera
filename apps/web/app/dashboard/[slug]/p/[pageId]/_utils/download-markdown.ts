/**
 * Names the exported file after the page.
 *
 * @param title - The page's title.
 * @returns A file name like `kickoff-notes.md`; `page.md` when the title has no letters or digits.
 */
export function getMarkdownFileName(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return `${slug || "page"}.md`;
}

/**
 * Saves text as a `.md` file through the browser's download.
 *
 * @param fileName - The name to save as.
 * @param markdown - The file's content.
 */
export function downloadMarkdown(fileName: string, markdown: string): void {
  const url = URL.createObjectURL(
    new Blob([markdown], { type: "text/markdown;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
