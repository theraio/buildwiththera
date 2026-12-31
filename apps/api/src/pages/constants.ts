import { page } from "../db/schemas/page.ts";

/** Every page column but `content`, which is large and only `page.get` returns. */
export const PAGE_TREE_COLUMNS = {
  id: page.id,
  clientId: page.clientId,
  parentId: page.parentId,
  kind: page.kind,
  title: page.title,
  icon: page.icon,
  position: page.position,
  shared: page.shared,
  updatedAt: page.updatedAt,
};
