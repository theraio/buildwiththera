import type { z } from "zod";
import type {
  portalFileUrlInputSchema,
  portalPageInputSchema,
  portalPageListItemSchema,
  portalPageSchema,
  portalPagesInputSchema,
} from "./schemas.ts";

export type PortalPagesInput = z.infer<typeof portalPagesInputSchema>;
export type PortalPageInput = z.infer<typeof portalPageInputSchema>;
export type PortalFileUrlInput = z.infer<typeof portalFileUrlInputSchema>;
export type PortalPageListItem = z.infer<typeof portalPageListItemSchema>;
export type PortalPage = z.infer<typeof portalPageSchema>;
