"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useState } from "react";
import { ROUTES } from "~/app/_constants/routes";
import { MenuIcon } from "~/components/icons";
import { Button, Sheet } from "~/components/ui";
import { FOCUS_RING } from "~/utils/focus-ring";
import SidebarContent from "./sidebar-content";
import type { AppSidebarProps } from "./types";

export default function AppSidebar({ userName, userEmail }: AppSidebarProps) {
  const pathname = usePathname();
  const { slug } = useParams<{ slug?: string }>();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // Following a link in the drawer closes it.
  const [menuPathname, setMenuPathname] = useState(pathname);
  if (menuPathname !== pathname) {
    setMenuPathname(pathname);
    setIsMenuOpen(false);
  }

  function handleOpenMenu() {
    setIsMenuOpen(true);
  }

  return (
    <>
      <aside
        aria-label="Sidebar"
        className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-border bg-muted/40 md:block"
      >
        <SidebarContent userName={userName} userEmail={userEmail} slug={slug} />
      </aside>
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/85 px-3 backdrop-blur-xl backdrop-saturate-150 md:hidden">
        <Link
          href={ROUTES.DASHBOARD}
          aria-label="thera dashboard"
          className={`rounded-sm ${FOCUS_RING}`}
        >
          <Image
            src="/brand/thera-horizontal.svg"
            alt=""
            width={80}
            height={24}
            className="dark:hidden"
            priority
          />
          <Image
            src="/brand/thera-horizontal-white.svg"
            alt=""
            width={80}
            height={24}
            className="hidden dark:block"
            priority
          />
        </Link>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Open menu"
          aria-expanded={isMenuOpen}
          onClick={handleOpenMenu}
        >
          <MenuIcon />
        </Button>
      </header>
      <Sheet
        open={isMenuOpen}
        onOpenChange={setIsMenuOpen}
        title="Menu"
        className="max-w-xs p-0 pt-6 [&>div:first-child]:px-6"
      >
        <SidebarContent userName={userName} userEmail={userEmail} slug={slug} />
      </Sheet>
    </>
  );
}
