import type { PageTreeItem, PageTreeNode } from "../_types/page-tree";

/**
 * Nests the flat list `page.tree` returns by `parentId`, each level ordered by `position`.
 *
 * @param items - The client's pages, in any order.
 * @returns The top-level pages. A page whose parent isn't in `items` counts as top-level, so
 * none is ever dropped.
 */
export function buildPageTree(items: PageTreeItem[]): PageTreeNode[] {
  const nodes = new Map<string, PageTreeNode>(
    items.map((item) => [item.id, { ...item, children: [] }]),
  );
  const roots: PageTreeNode[] = [];

  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    (parent ? parent.children : roots).push(node);
  }

  const byPosition = (a: PageTreeNode, b: PageTreeNode) =>
    a.position - b.position || a.id.localeCompare(b.id);
  roots.sort(byPosition);
  for (const node of nodes.values()) node.children.sort(byPosition);

  return roots;
}

/**
 * Finds the ids of every page above one, so the tree can open down to it.
 *
 * @param items - The client's pages.
 * @param pageId - The page to start from.
 * @returns The ids of its parent, grandparent and so on.
 */
export function getAncestorIds(
  items: PageTreeItem[],
  pageId: string | undefined,
): string[] {
  const parentById = new Map(items.map((item) => [item.id, item.parentId]));
  const ancestors: string[] = [];

  for (
    let parentId = pageId ? parentById.get(pageId) : undefined;
    parentId && !ancestors.includes(parentId);
    parentId = parentById.get(parentId)
  ) {
    ancestors.push(parentId);
  }

  return ancestors;
}
