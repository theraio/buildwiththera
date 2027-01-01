import Image from "next/image";
import Link from "next/link";
import { ROUTES } from "~/app/_constants/routes";
import WorkspaceSidebar from "~/app/dashboard/[slug]/_components/workspace-sidebar";
import UserMenu from "~/app/dashboard/_components/user-menu";
import { ConditionalContainer } from "~/components/ui";
import { FOCUS_RING } from "~/utils/focus-ring";
import DashboardNav from "../dashboard-nav";
import type { SidebarContentProps } from "./types";

export default function SidebarContent({
  userName,
  userEmail,
  slug,
}: SidebarContentProps) {
  return (
    <div className="flex h-full min-h-0 flex-col gap-6 p-3">
      <Link
        href={ROUTES.DASHBOARD}
        aria-label="thera dashboard"
        className={`w-fit shrink-0 rounded-sm px-2 pt-2 ${FOCUS_RING}`}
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
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto">
        {/* Inside a client workspace the sidebar is that client's only; the logo leads back out. */}
        <ConditionalContainer conditional={!slug}>
          <DashboardNav />
        </ConditionalContainer>
        <ConditionalContainer conditional={Boolean(slug)}>
          <WorkspaceSidebar slug={slug ?? ""} />
        </ConditionalContainer>
      </div>
      <div className="shrink-0 border-t border-border pt-3">
        <UserMenu name={userName} email={userEmail} />
      </div>
    </div>
  );
}
