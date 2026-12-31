import type { z } from "zod";
import type { PAGE_KINDS } from "./constants.ts";
import type {
  createPageInputSchema,
  movePageInputSchema,
  pageIdInputSchema,
  pageSchema,
  pageTreeInputSchema,
  pageTitleInputSchema,
  pageTreeItemSchema,
  setPageSharedInputSchema,
  updatePageInputSchema,
} from "./schemas.ts";

export type PageKind = (typeof PAGE_KINDS)[number];
export type PageTreeInput = z.infer<typeof pageTreeInputSchema>;
export type PageIdInput = z.infer<typeof pageIdInputSchema>;
export type CreatePageInput = z.infer<typeof createPageInputSchema>;
export type PageTitleInput = z.infer<typeof pageTitleInputSchema>;
export type UpdatePageInput = z.infer<typeof updatePageInputSchema>;
export type MovePageInput = z.infer<typeof movePageInputSchema>;
export type SetPageSharedInput = z.infer<typeof setPageSharedInputSchema>;
export type Page = z.infer<typeof pageSchema>;
export type PageTreeItem = z.infer<typeof pageTreeItemSchema>;
