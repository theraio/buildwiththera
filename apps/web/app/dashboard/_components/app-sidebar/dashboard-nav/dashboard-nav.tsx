"use client";

import { usePathname } from "next/navigation";
import NavLink, {
  SIDEBAR_LINK_CLASS,
} from "~/app/dashboard/_components/nav-link";
import { DASHBOARD_LINKS } from "./constants";
import { getActiveDashboardHref } from "./utils";

export default function DashboardNav() {
  const activeHref = getActiveDashboardHref(usePathname());

  return (
    <nav aria-label="Dashboard">
      <ul className="flex flex-col gap-0.5">
        {DASHBOARD_LINKS.map(({ label, href, Icon }) => {
          const isActive = href === activeHref;

          return (
            <li key={href}>
              <NavLink
                href={href}
                active={isActive}
                icon={<Icon />}
                className={SIDEBAR_LINK_CLASS}
              >
                {label}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
