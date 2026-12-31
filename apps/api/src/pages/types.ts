import type { PageKind } from "@thera/contracts/pages";

/** The columns of a page that decide where it sits in the tree. */
export type PageNode = { id: string; parentId: string | null; kind: PageKind };
