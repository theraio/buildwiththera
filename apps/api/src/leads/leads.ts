import { CLIENT_ERRORS } from "@thera/contracts/clients";
import {
  LEAD_ERRORS,
  convertLeadInputSchema,
  convertLeadOutputSchema,
  leadIdInputSchema,
  leadListItemSchema,
  leadSchema,
  updateLeadInputSchema,
} from "@thera/contracts/leads";
import { TRPCError } from "@trpc/server";
import { and, desc, eq, isNull } from "drizzle-orm";
import { getAvailableSlug, insertClientWithPages } from "../clients/utils.ts";
import type { Database } from "../db/client.ts";
import { isUniqueViolation } from "../db/utils.ts";
import { client } from "../db/schemas/client.ts";
import { lead } from "../db/schemas/lead.ts";
import { page } from "../db/schemas/page.ts";
import { ownerProcedure, router } from "../trpc/trpc.ts";
import { buildAnalysisContent } from "./analysis.ts";
import { LEAD_COLUMNS, LEAD_LIST_COLUMNS } from "./constants.ts";
import { foldIncome } from "./utils.ts";

function notFound() {
  return new TRPCError({ code: "NOT_FOUND", message: LEAD_ERRORS.notFound });
}

/** A lead with its workspace's slug, or `null` when it doesn't exist or was deleted. */
async function getLead(db: Database, id: string) {
  const [row] = await db
    .select({ ...LEAD_COLUMNS, client: { slug: client.slug } })
    .from(lead)
    .leftJoin(client, eq(client.id, lead.clientId))
    .where(and(eq(lead.id, id), isNull(lead.deletedAt)));
  if (!row) return null;
  // A left join gives `{ slug: null }`, not null, when there is no client.
  return foldIncome({
    ...row,
    client: row.client?.slug == null ? null : { slug: row.client.slug },
  });
}

export const leadRouter = router({
  // Newest first. Filtering and sorting happen in the web.
  list: ownerProcedure
    .output(leadListItemSchema.array())
    .query(async ({ ctx }) => {
      const rows = await ctx.db
        .select(LEAD_LIST_COLUMNS)
        .from(lead)
        .where(isNull(lead.deletedAt))
        .orderBy(desc(lead.createdAt), desc(lead.id));
      return rows.map(foldIncome);
    }),

  get: ownerProcedure
    .input(leadIdInputSchema)
    .output(leadSchema)
    .query(async ({ ctx, input }) => {
      const row = await getLead(ctx.db, input.id);
      if (!row) throw notFound();
      return row;
    }),

  // Research fields come only from the MCP connector; the owner changes the status and the notes.
  update: ownerProcedure
    .input(updateLeadInputSchema)
    .output(leadSchema)
    .mutation(async ({ ctx, input }) => {
      const { id, ...values } = input;
      // Drizzle refuses an update with nothing to set.
      if (Object.values(values).some((value) => value !== undefined)) {
        await ctx.db
          .update(lead)
          .set(values)
          .where(and(eq(lead.id, id), isNull(lead.deletedAt)));
      }
      const row = await getLead(ctx.db, id);
      if (!row) throw notFound();
      return row;
    }),

  // The client, its pages and the lead's link to it go in together or not at all.
  convert: ownerProcedure
    .input(convertLeadInputSchema)
    .output(convertLeadOutputSchema)
    .mutation(async ({ ctx, input }) => {
      const { id, ...values } = input;
      const slug = await getAvailableSlug(ctx.db, values.name);

      try {
        return await ctx.db.transaction(async (tx) => {
          // The lock makes a double click wait, then see the client_id the first one set.
          const [row] = await tx
            .select()
            .from(lead)
            .where(and(eq(lead.id, id), isNull(lead.deletedAt)))
            .for("update");
          if (!row) throw notFound();
          if (row.clientId) {
            throw new TRPCError({
              code: "CONFLICT",
              message: LEAD_ERRORS.alreadyConverted,
            });
          }

          const created = await insertClientWithPages(tx, { ...values, slug });
          const analysis = created.pages.find((p) => p.kind === "analysis");
          if (!analysis) throw new Error("Template has no analysis page");

          await tx
            .update(page)
            .set({ content: buildAnalysisContent(foldIncome(row)) })
            .where(eq(page.id, analysis.id));
          await tx
            .update(lead)
            .set({ status: "won", clientId: created.client.id })
            .where(eq(lead.id, id));

          return { slug: created.client.slug, pageId: analysis.id };
        });
      } catch (error) {
        // Another create took the slug between the lookup and the insert.
        if (isUniqueViolation(error)) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: CLIENT_ERRORS.slugTaken,
          });
        }
        throw error;
      }
    }),
});
