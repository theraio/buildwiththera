import { joinPath } from "@thera/contracts/routes";
import { ROUTES } from "~/app/_constants/routes";

/**
 * Gets the URL of a client's portal, where they sign in with an emailed code.
 *
 * @param slug - The client's slug.
 * @returns The portal path, e.g. `/c/acme`.
 */
export function getPortalPath(slug: string): string {
  return joinPath(ROUTES.PORTAL, encodeURIComponent(slug));
}

/**
 * Gets the URL of one shared page in a client's portal.
 *
 * @param slug - The client's slug.
 * @param pageId - The page's id.
 * @returns The page path, e.g. `/c/acme/p/<id>`.
 */
export function getPortalPagePath(slug: string, pageId: string): string {
  return joinPath(getPortalPath(slug), "p", encodeURIComponent(pageId));
}
