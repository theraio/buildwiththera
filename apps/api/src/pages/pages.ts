import { CLIENT_ERRORS } from "@thera/contracts/clients";
import {
  PAGE_ERRORS,
  SHAREABLE_PAGE_KINDS,
  TEMPLATE_PAGE_KINDS,
  createPageInputSchema,
  movePageInputSchema,
  pageIdInputSchema,
  pageSchema,
  pageTreeInputSchema,
  pageTreeItemSchema,
  setPageSharedInputSchema,
  updatePageInputSchema,
} from "@thera/contracts/pages";
import { TRPCError } from "@trpc/server";
import { and, asc, eq, isNull, max } from "drizzle-orm";
import { client } from "../db/schemas/client.ts";
import { page } from "../db/schemas/page.ts";
import { ownerProcedure, router } from "../trpc/trpc.ts";
import { PAGE_TREE_COLUMNS } from "./constants.ts";
import { getSubtree } from "./utils.ts";

function notFound() {
  return new TRPCError({ code: "NOT_FOUND", message: PAGE_ERRORS.notFound });
}

function badRequest(message: string) {
  return new TRPCError({ code: "BAD_REQUEST", message });
}

export const pageRouter = router({
  // Flat, ordered by parent and position: the web builds the tree.
  tree: ownerProcedure
    .input(pageTreeInputSchema)
    .output(pageTreeItemSchema.array())
    .query(({ ctx, input }) =>
      ctx.db
        .select(PAGE_TREE_COLUMNS)
        .from(page)
        .where(eq(page.clientId, input.clientId))
        .orderBy(asc(page.parentId), asc(page.position), asc(page.id)),
    ),

  get: ownerProcedure
    .input(pageIdInputSchema)
    .output(pageSchema)
    .query(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select()
        .from(page)
        .where(eq(page.id, input.id));
      if (!row) throw notFound();
      return row;
    }),

  // A custom page, appended after its siblings.
  create: ownerProcedure
    .input(createPageInputSchema)
    .output(pageTreeItemSchema)
    .mutation(({ ctx, input }) =>
      ctx.db.transaction(async (tx) => {
        // Locks the client's tree, so two creates can't take the same position.
        const [owner] = await tx
          .select({ id: client.id })
          .from(client)
          .where(eq(client.id, input.clientId))
          .for("update");
        if (!owner) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: CLIENT_ERRORS.notFound,
          });
        }

        if (input.parentId) {
          const [parent] = await tx
            .select({ clientId: page.clientId })
            .from(page)
            .where(eq(page.id, input.parentId));
          if (!parent) {
            throw new TRPCError({
              code: "NOT_FOUND",
              message: PAGE_ERRORS.parentNotFound,
            });
          }
          if (parent.clientId !== input.clientId) {
            throw badRequest(PAGE_ERRORS.differentClient);
          }
        }

        const [{ last }] = await tx
          .select({ last: max(page.position) })
          .from(page)
          .where(
            and(
              eq(page.clientId, input.clientId),
              input.parentId
                ? eq(page.parentId, input.parentId)
                : isNull(page.parentId),
            ),
          );
        const [created] = await tx
          .insert(page)
          .values({
            clientId: input.clientId,
            parentId: input.parentId ?? null,
            kind: "custom",
            title: input.title,
            position: last === null ? 0 : last + 1,
          })
          .returning(PAGE_TREE_COLUMNS);
        return created;
      }),
    ),

  // Returns no content: autosave calls this often and the web already has what it sent.
  update: ownerProcedure
    .input(updatePageInputSchema)
    .output(pageTreeItemSchema)
    .mutation(async ({ ctx, input }) => {
      const { id, ...values } = input;
      const [row] = await ctx.db
        .update(page)
        .set({ ...values, updatedAt: new Date() })
        .where(eq(page.id, id))
        .returning(PAGE_TREE_COLUMNS);
      if (!row) throw notFound();
      return row;
    }),

  // Siblings (in the new parent, and in the old one if it changed) are renumbered 0..n-1.
  move: ownerProcedure
    .input(movePageInputSchema)
    .output(pageTreeItemSchema)
    .mutation(({ ctx, input }) =>
      ctx.db.transaction(async (tx) => {
        const [target] = await tx
          .select({ clientId: page.clientId })
          .from(page)
          .where(eq(page.id, input.id));
        if (!target) throw notFound();

        // Locks the client's tree, so concurrent moves can't leave gaps or duplicates.
        await tx
          .select({ id: client.id })
          .from(client)
          .where(eq(client.id, target.clientId))
          .for("update");
        const pages = await tx
          .select(PAGE_TREE_COLUMNS)
          .from(page)
          .where(eq(page.clientId, target.clientId))
          .orderBy(asc(page.position), asc(page.id));
        const moving = pages.find((row) => row.id === input.id);
        if (!moving) throw notFound();

        if (input.parentId) {
          const parent = pages.find((row) => row.id === input.parentId);
          if (!parent) {
            const [elsewhere] = await tx
              .select({ id: page.id })
              .from(page)
              .where(eq(page.id, input.parentId));
            throw elsewhere
              ? badRequest(PAGE_ERRORS.differentClient)
              : new TRPCError({
                  code: "NOT_FOUND",
                  message: PAGE_ERRORS.parentNotFound,
                });
          }
          // A page can't go under itself or anything beneath it.
          if (
            getSubtree(pages, moving.id).some((row) => row.id === parent.id)
          ) {
            throw badRequest(PAGE_ERRORS.invalidMove);
          }
        }

        const siblingsOf = (parentId: string | null) =>
          pages.filter(
            (row) => row.parentId === parentId && row.id !== moving.id,
          );
        const destination = siblingsOf(input.parentId);
        destination.splice(
          Math.min(input.position, destination.length),
          0,
          moving,
        );
        const groups = [{ parentId: input.parentId, siblings: destination }];
        if (moving.parentId !== input.parentId) {
          groups.push({
            parentId: moving.parentId,
            siblings: siblingsOf(moving.parentId),
          });
        }

        for (const { parentId, siblings } of groups) {
          for (const [position, row] of siblings.entries()) {
            if (row.position === position && row.parentId === parentId) {
              continue;
            }
            await tx
              .update(page)
              .set({
                parentId,
                position,
                // Only the moved page counts as edited, not the ones that shifted around it.
                updatedAt: row.id === moving.id ? new Date() : row.updatedAt,
              })
              .where(eq(page.id, row.id));
          }
        }

        const [moved] = await tx
          .select(PAGE_TREE_COLUMNS)
          .from(page)
          .where(eq(page.id, moving.id));
        return moved;
      }),
    ),

  setShared: ownerProcedure
    .input(setPageSharedInputSchema)
    .output(pageTreeItemSchema)
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .select({ kind: page.kind })
        .from(page)
        .where(eq(page.id, input.id));
      if (!row) throw notFound();
      if (!(SHAREABLE_PAGE_KINDS as readonly string[]).includes(row.kind)) {
        throw badRequest(PAGE_ERRORS.notShareable);
      }

      const [updated] = await ctx.db
        .update(page)
        .set({ shared: input.shared, updatedAt: new Date() })
        .where(eq(page.id, input.id))
        .returning(PAGE_TREE_COLUMNS);
      return updated;
    }),

  // Its sub-pages go with it (`ON DELETE CASCADE`), so a page holding a template page is kept too.
  delete: ownerProcedure
    .input(pageIdInputSchema)
    .output(pageIdInputSchema)
    .mutation(({ ctx, input }) =>
      ctx.db.transaction(async (tx) => {
        const [target] = await tx
          .select({ clientId: page.clientId })
          .from(page)
          .where(eq(page.id, input.id));
        if (!target) throw notFound();

        // Locks the client's tree, so a move can't slip a template page under this one between
        // the check and the delete.
        await tx
          .select({ id: client.id })
          .from(client)
          .where(eq(client.id, target.clientId))
          .for("update");
        const pages = await tx
          .select({ id: page.id, parentId: page.parentId, kind: page.kind })
          .from(page)
          .where(eq(page.clientId, target.clientId));
        if (!pages.some((row) => row.id === input.id)) throw notFound();

        const holdsTemplate = getSubtree(pages, input.id).some((row) =>
          (TEMPLATE_PAGE_KINDS as readonly string[]).includes(row.kind),
        );
        if (holdsTemplate) throw badRequest(PAGE_ERRORS.templateProtected);

        await tx.delete(page).where(eq(page.id, input.id));
        return { id: input.id };
      }),
    ),
});
