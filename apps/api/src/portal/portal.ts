import {
  FILE_ERRORS,
  FILE_URL_TTL_SECONDS,
  fileUrlSchema,
} from "@thera/contracts/files";
import {
  PORTAL_ERRORS,
  portalFileUrlInputSchema,
  portalPageInputSchema,
  portalPageListItemSchema,
  portalPageSchema,
  portalPagesInputSchema,
} from "@thera/contracts/portal";
import { TRPCError } from "@trpc/server";
import { and, asc, eq } from "drizzle-orm";
import { file } from "../db/schemas/file.ts";
import { page } from "../db/schemas/page.ts";
import { clientProcedure, router } from "../trpc/trpc.ts";
import { contentReferencesFile, getPortalPageFilter } from "./utils.ts";

// Not found for everything outside the portal's filter (unshared, branding, custom, another
// client's), the same answer for all, so it doesn't say which pages exist.
function notFound() {
  return new TRPCError({ code: "NOT_FOUND", message: PORTAL_ERRORS.notFound });
}

// Read-only on purpose: no mutation belongs here.
export const portalRouter = router({
  pages: clientProcedure
    .input(portalPagesInputSchema)
    .output(portalPageListItemSchema.array())
    .query(({ ctx }) =>
      ctx.db
        .select({
          id: page.id,
          title: page.title,
          kind: page.kind,
          updatedAt: page.updatedAt,
        })
        .from(page)
        .where(getPortalPageFilter(ctx.clientId))
        .orderBy(asc(page.position), asc(page.id)),
    ),

  page: clientProcedure
    .input(portalPageInputSchema)
    .output(portalPageSchema)
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({
          id: page.id,
          title: page.title,
          kind: page.kind,
          updatedAt: page.updatedAt,
          content: page.content,
        })
        .from(page)
        .where(and(getPortalPageFilter(ctx.clientId), eq(page.id, input.id)));
      if (!row) throw notFound();
      return row;
    }),

  // The only way the portal reads an upload: a file of that shared page (`file.page_id`, same
  // client) that the page's content actually references. `file.url` stays owner-only.
  fileUrl: clientProcedure
    .input(portalFileUrlInputSchema)
    .output(fileUrlSchema)
    .query(async ({ ctx, input }) => {
      const [shared] = await ctx.db
        .select({ content: page.content })
        .from(page)
        .where(
          and(getPortalPageFilter(ctx.clientId), eq(page.id, input.pageId)),
        );
      if (!shared) throw notFound();

      const [row] = await ctx.db
        .select({ storageKey: file.storageKey })
        .from(file)
        .where(
          and(
            eq(file.id, input.fileId),
            eq(file.pageId, input.pageId),
            eq(file.clientId, ctx.clientId),
          ),
        );
      if (!row || !contentReferencesFile(shared.content, input.fileId)) {
        throw notFound();
      }
      if (!ctx.storage) {
        throw new TRPCError({
          code: "SERVICE_UNAVAILABLE",
          message: FILE_ERRORS.uploadsDisabled,
        });
      }

      return {
        url: await ctx.storage.getSignedUrl(
          row.storageKey,
          FILE_URL_TTL_SECONDS,
        ),
      };
    }),
});
