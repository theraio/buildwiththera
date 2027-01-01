import { ROUTES } from "~/app/_constants/routes";

/**
 * Picks the top-level section to light in the sidebar. Inside a client nothing lights here:
 * the client's own section below does.
 *
 * @param pathname - The current path.
 * @returns `ROUTES.TASKS` on My tasks, `ROUTES.LEADS` on Leads, `ROUTES.DASHBOARD` on the client list, otherwise undefined.
 */
export function getActiveDashboardHref(pathname: string): string | undefined {
  if (pathname.startsWith(ROUTES.TASKS)) return ROUTES.TASKS;
  if (pathname.startsWith(ROUTES.LEADS)) return ROUTES.LEADS;
  if (pathname === ROUTES.DASHBOARD) return ROUTES.DASHBOARD;
  return undefined;
}
