import { FILE_URL_SCHEME } from "@thera/contracts/files";
import { SHAREABLE_PAGE_KINDS } from "@thera/contracts/pages";
import { and, eq, inArray } from "drizzle-orm";
import { page } from "../db/schemas/page.ts";

/**
 * Whether a page's content points at a file (`thera-file:<id>` in a block's URL).
 *
 * @param content - The page's BlockNote blocks.
 * @param fileId - The file's id (a validated uuid, so it can't break out of the serialized JSON).
 * @returns `true` when some block references it.
 */
export function contentReferencesFile(
  content: unknown[],
  fileId: string,
): boolean {
  return JSON.stringify(content).includes(`${FILE_URL_SCHEME}${fileId}`);
}

/**
 * The only pages a client can see: the client's own, shared, and of a shareable kind (onboarding,
 * contract, analysis). Every portal query uses it, so branding, custom and unshared pages can't
 * be reached through any route.
 *
 * @param clientId - The client the session has access to (`ctx.clientId`).
 * @returns The `where` condition.
 */
export function getPortalPageFilter(clientId: string) {
  return and(
    eq(page.clientId, clientId),
    eq(page.shared, true),
    // Spread: `inArray` wants a mutable array.
    inArray(page.kind, [...SHAREABLE_PAGE_KINDS]),
  );
}
