import { ROUTES } from "~/app/_constants/routes";
import { ListChecksIcon, UsersIcon } from "~/components/icons";

/** The dashboard's top-level sections; a client workspace belongs to Clients. */
export const DASHBOARD_LINKS = [
  { label: "Clients", href: ROUTES.DASHBOARD, Icon: UsersIcon },
  { label: "My tasks", href: ROUTES.TASKS, Icon: ListChecksIcon },
] as const;
