import { ROUTES } from "~/app/_constants/routes";
import { ListChecksIcon, TargetIcon, UsersIcon } from "~/components/icons";

/** The dashboard's top-level sections. */
export const DASHBOARD_LINKS = [
  { label: "Clients", href: ROUTES.DASHBOARD, Icon: UsersIcon },
  { label: "My tasks", href: ROUTES.TASKS, Icon: ListChecksIcon },
  { label: "Leads", href: ROUTES.LEADS, Icon: TargetIcon },
] as const;
