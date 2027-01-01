import Image from "next/image";
import Link from "next/link";
import { ROUTES } from "~/app/_constants/routes";
import { FOCUS_RING } from "~/utils/focus-ring";
import UserMenu from "../user-menu";
import DashboardNav from "./dashboard-nav";
import type { DashboardTopBarProps } from "./types";

export default function DashboardTopBar({
  userName,
  userEmail,
}: DashboardTopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-background/85 px-3 backdrop-blur-xl backdrop-saturate-150 sm:gap-5 sm:px-5">
      <Link
        href={ROUTES.DASHBOARD}
        aria-label="thera dashboard"
        className={`shrink-0 rounded-sm ${FOCUS_RING}`}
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
      <span aria-hidden className="h-5 w-px shrink-0 bg-border max-sm:hidden" />
      <DashboardNav />
      <div className="ml-auto">
        <UserMenu name={userName} email={userEmail} />
      </div>
    </header>
  );
}
