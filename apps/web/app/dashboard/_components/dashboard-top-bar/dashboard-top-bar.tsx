import Image from "next/image";
import Link from "next/link";
import { ROUTES } from "~/app/_constants/routes";
import { ThemeToggle } from "~/components/theme-toggle";
import { FOCUS_RING } from "../../_constants/focus-ring";
import UserMenu from "../user-menu";
import { LINK_CLASS } from "./constants";
import type { DashboardTopBarProps } from "./types";

export default function DashboardTopBar({
  userName,
  userEmail,
}: DashboardTopBarProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-background px-4">
      <nav aria-label="Dashboard" className="flex items-center gap-4">
        <Link
          href={ROUTES.DASHBOARD}
          aria-label="thera dashboard"
          className={`rounded-sm ${FOCUS_RING}`}
        >
          {/* Primary logo without "LLC" (under 32px high); swapped by theme since the SVGs are single-colour. */}
          <Image
            src="/brand/thera-horizontal.svg"
            alt=""
            width={87}
            height={26}
            className="dark:hidden"
            priority
          />
          <Image
            src="/brand/thera-horizontal-white.svg"
            alt=""
            width={87}
            height={26}
            className="hidden dark:block"
            priority
          />
        </Link>
        <Link href={ROUTES.TASKS} className={LINK_CLASS}>
          My tasks
        </Link>
      </nav>
      <div className="flex items-center gap-3">
        <ThemeToggle />
        <UserMenu name={userName} email={userEmail} />
      </div>
    </header>
  );
}
