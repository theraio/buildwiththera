import { z } from "zod";
import { MAX_SLUG_LENGTH, SLUG_PATTERN } from "../clients/constants.ts";
import { PAGE_KINDS } from "../pages/constants.ts";
import { PORTAL_ERRORS } from "./constants.ts";

const slugSchema = z
  .string({ error: PORTAL_ERRORS.slugInvalid })
  .max(MAX_SLUG_LENGTH, PORTAL_ERRORS.slugInvalid)
  .regex(SLUG_PATTERN, PORTAL_ERRORS.slugInvalid);

const idSchema = z.uuid(PORTAL_ERRORS.idInvalid);

export const portalPagesInputSchema = z.object({ slug: slugSchema });

export const portalPageInputSchema = z.object({
  slug: slugSchema,
  id: idSchema,
});

export const portalFileUrlInputSchema = z.object({
  slug: slugSchema,
  pageId: idSchema,
  fileId: idSchema,
});

export const portalPageListItemSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  kind: z.enum(PAGE_KINDS),
  updatedAt: z.date(),
});

export const portalPageSchema = portalPageListItemSchema.extend({
  content: z.array(z.unknown()),
});
