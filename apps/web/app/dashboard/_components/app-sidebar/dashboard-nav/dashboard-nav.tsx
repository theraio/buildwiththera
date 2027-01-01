"use client";

import { usePathname } from "next/navigation";
import { ROUTES } from "~/app/_constants/routes";
import NavLink from "~/app/dashboard/_components/nav-link";
import { DASHBOARD_LINKS } from "./constants";

export default function DashboardNav() {
  const pathname = usePathname();
  // Inside a client the lit item is the client's own section, so Clients only lights on the list.
  const activeHref = pathname.startsWith(ROUTES.TASKS)
    ? ROUTES.TASKS
    : pathname === ROUTES.DASHBOARD
      ? ROUTES.DASHBOARD
      : undefined;

  return (
    <nav aria-label="Dashboard">
      <ul className="flex flex-col gap-0.5">
        {DASHBOARD_LINKS.map(({ label, href, Icon }) => (
          <li key={href}>
            <NavLink
              href={href}
              active={href === activeHref}
              icon={<Icon />}
              className="h-8 rounded-lg px-2"
            >
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
