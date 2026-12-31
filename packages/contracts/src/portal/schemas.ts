import { z } from "zod";
import { PAGE_KINDS } from "../pages/constants.ts";
import { PORTAL_ERRORS } from "./constants.ts";

// Same shape rules as a client slug; a non-matching slug can't belong to a client, so it never
// reaches the database.
const slugSchema = z
  .string({ error: PORTAL_ERRORS.slugInvalid })
  .max(100, PORTAL_ERRORS.slugInvalid)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, PORTAL_ERRORS.slugInvalid);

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

/** A shared page in the client's list: no content. `kind` is always a shareable one (the API filters on it). */
export const portalPageListItemSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  kind: z.enum(PAGE_KINDS),
  updatedAt: z.date(),
});

export const portalPageSchema = portalPageListItemSchema.extend({
  content: z.array(z.unknown()),
});
