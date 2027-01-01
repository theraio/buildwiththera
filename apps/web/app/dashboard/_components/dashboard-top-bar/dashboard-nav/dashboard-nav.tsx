"use client";

import { usePathname } from "next/navigation";
import { ROUTES } from "~/app/_constants/routes";
import NavLink from "../../nav-link";
import { DASHBOARD_LINKS } from "./constants";

export default function DashboardNav() {
  const pathname = usePathname();
  const onMyTasks = pathname.startsWith(ROUTES.TASKS);

  return (
    <nav aria-label="Dashboard">
      <ul className="flex items-center gap-1">
        {DASHBOARD_LINKS.map(({ label, href, Icon }) => (
          <li key={href}>
            <NavLink
              href={href}
              active={href === ROUTES.TASKS ? onMyTasks : !onMyTasks}
              icon={<Icon />}
              className="h-9 rounded-full px-3.5"
            >
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
