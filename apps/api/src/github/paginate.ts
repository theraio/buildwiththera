import { MAX_PAGES, PAGE_SIZE } from "./constants.ts";

/**
 * Reads a GitHub list page by page.
 *
 * @param getPage - Fetches one page (1-based) of up to `PAGE_SIZE` items.
 * @param isDone - Optional: whether the page just read is the last one needed (a sorted list that
 *   went past the range of interest).
 * @returns The items of every page read, at most `MAX_PAGES` pages.
 */
export async function paginate<T>(
  getPage: (page: number) => Promise<T[]>,
  isDone: (items: T[]) => boolean = () => false,
): Promise<T[]> {
  const all: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const items = await getPage(page);
    all.push(...items);
    if (items.length < PAGE_SIZE || isDone(items)) break;
  }
  return all;
}
