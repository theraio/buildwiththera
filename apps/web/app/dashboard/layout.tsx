import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { ROUTES } from "~/app/_constants/routes";
import { getSessionUser } from "~/utils/session";
import AppSidebar from "./_components/app-sidebar";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Every `/dashboard/*` page renders inside this layout, so one check guards them all.
  const userSession = await getSessionUser();
  if (!userSession) redirect(ROUTES.LOGIN);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground md:flex-row">
      <a
        href="#main"
        className="fixed top-3 left-3 z-40 -translate-y-20 rounded-full bg-action px-4 py-2 text-sm font-semibold text-action-foreground outline-none focus-visible:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary"
      >
        Skip to content
      </a>
      <AppSidebar userName={userSession.name} userEmail={userSession.email} />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
