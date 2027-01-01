import { joinPath } from "@thera/contracts/routes";
import { ROUTES } from "~/app/_constants/routes";

/**
 * Gets the URL of a client's workspace.
 *
 * @param slug - The client's slug.
 * @returns The workspace path, e.g. `/dashboard/acme`.
 */
export function getWorkspacePath(slug: string): string {
  return joinPath(ROUTES.DASHBOARD, slug);
}

/**
 * Gets the URL of one page of a client's workspace.
 *
 * @param slug - The client's slug.
 * @param pageId - The page's id.
 * @returns The page path, e.g. `/dashboard/acme/p/<id>`.
 */
export function getPagePath(slug: string, pageId: string): string {
  return joinPath(getWorkspacePath(slug), "p", pageId);
}

/**
 * Gets the URL of a client's kanban board.
 *
 * @param slug - The client's slug.
 * @returns The board path, e.g. `/dashboard/acme/tasks`.
 */
export function getTasksPath(slug: string): string {
  return joinPath(getWorkspacePath(slug), "tasks");
}

/**
 * Gets the URL of one lead's detail page.
 *
 * @param id - The lead's id.
 * @returns The lead path, e.g. `/dashboard/leads/<id>`.
 */
export function getLeadPath(id: string): string {
  return joinPath(ROUTES.LEADS, id);
}
