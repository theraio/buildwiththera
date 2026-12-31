import type { PageNode } from "./types.ts";

/**
 * Lists a page and everything under it.
 *
 * @param pages - All the pages of one client.
 * @param rootId - The id of the page to start from.
 * @returns The page itself, then its descendants (empty when `rootId` isn't in `pages`).
 */
export function getSubtree<T extends PageNode>(
  pages: T[],
  rootId: string,
): T[] {
  const root = pages.find((candidate) => candidate.id === rootId);
  if (!root) return [];

  const subtree = [root];
  // Grows while it's walked: each page's children are appended behind it.
  for (const node of subtree) {
    subtree.push(
      ...pages.filter((candidate) => candidate.parentId === node.id),
    );
  }
  return subtree;
}
