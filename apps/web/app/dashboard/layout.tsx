import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { ROUTES } from "~/app/_constants/routes";
import { getSessionUser } from "~/utils/session";
import DashboardTopBar from "./_components/dashboard-top-bar";

// Private area: keep it out of search results.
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
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <DashboardTopBar
        userName={userSession.name}
        userEmail={userSession.email}
      />
      {children}
    </div>
  );
}
