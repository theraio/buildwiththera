import type { PageTreeNode } from "../../_types/page-tree";

export interface PageTreeProps {
  slug: string;
  nodes: PageTreeNode[];
  /** The page being viewed: highlighted, and its ancestors start expanded. */
  activePageId?: string;
  /** Ids of the pages above `activePageId`. */
  activeAncestorIds?: string[];
}
