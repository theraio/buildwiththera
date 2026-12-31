import { TRPCClientError } from "@trpc/client";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getPortalPath } from "~/app/_utils/get-portal-path";
import { createServerClient } from "~/widgets/trpc";

/**
 * Gets a shared page for a Server Component, once per request however many parts ask. A visitor
 * without a client session for the slug is sent to the portal's sign-in; a page that doesn't
 * exist, isn't shared, or isn't theirs is a 404 (the same for all, so it says nothing about which
 * pages exist).
 *
 * @param slug - The client's slug, from the URL.
 * @param pageId - The page's id, from the URL.
 * @returns The page, with its content.
 */
export const getPortalPage = cache(async (slug: string, pageId: string) => {
  const trpc = await createServerClient();

  try {
    return await trpc.portal.page.query({ slug, id: pageId });
  } catch (error) {
    const code = error instanceof TRPCClientError ? error.data?.code : null;
    if (code === "UNAUTHORIZED" || code === "FORBIDDEN") {
      redirect(getPortalPath(slug));
    }
    if (code === "NOT_FOUND" || code === "BAD_REQUEST") notFound();
    throw error;
  }
});
