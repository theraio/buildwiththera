import {
  FILE_ERRORS,
  FILE_URL_TTL_SECONDS,
  fileIdInputSchema,
  fileUrlSchema,
} from "@thera/contracts/files";
import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { file } from "../db/schemas/file.ts";
import { ownerProcedure, router } from "../trpc/trpc.ts";

export const fileRouter = router({
  // The owner's way to read an upload: the bucket is private, so every link is presigned for a few
  // minutes. The row check is what ties a link to a file this API stored.
  // Owner only, and any file by id. The client portal never calls it: it uses `portal.fileUrl`,
  // which only presigns files of a shared page that the page references.
  url: ownerProcedure
    .input(fileIdInputSchema)
    .output(fileUrlSchema)
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({ storageKey: file.storageKey })
        .from(file)
        .where(eq(file.id, input.id));
      if (!row) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: FILE_ERRORS.notFound,
        });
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
