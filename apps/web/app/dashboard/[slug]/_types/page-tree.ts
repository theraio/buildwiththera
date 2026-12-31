import type { RouterOutputs } from "~/widgets/trpc/client";

/** One row of `page.tree`: a page without its content. */
export type PageTreeItem = RouterOutputs["page"]["tree"][number];

/** A page with the pages nested under it. */
export interface PageTreeNode extends PageTreeItem {
  children: PageTreeNode[];
}
