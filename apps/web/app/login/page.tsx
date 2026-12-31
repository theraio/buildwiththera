import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ROUTES } from "~/app/_constants/routes";
import { getSessionUser } from "~/utils/session";
import LoginCard from "./_components/login-card";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Already signed in as the owner: skip the form.
  const userSession = await getSessionUser();
  if (userSession) redirect(ROUTES.DASHBOARD);

  const { error } = await searchParams;
  const hasError = error !== undefined;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6">
      <LoginCard hasError={hasError} />
    </main>
  );
}
