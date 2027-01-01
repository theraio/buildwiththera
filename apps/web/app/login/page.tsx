import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { ROUTES } from "~/app/_constants/routes";
import { getOAuthQuery, toSearchString } from "~/utils/oauth-query";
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
  const params = await searchParams;
  // Already signed in as the owner: skip the form, unless a connector's authorization is waiting
  // (`prompt=login` asks to sign in again, so the flow can't be resumed without the form).
  const userSession = await getSessionUser();
  if (userSession && !getOAuthQuery(toSearchString(params))) {
    redirect(ROUTES.DASHBOARD);
  }

  const { error } = params;
  const hasError = error !== undefined;

  return (
    // The landing's negative treatment: the way in looks like the way you came.
    <main
      data-surface="login"
      className="dark flex min-h-dvh flex-col items-center justify-center gap-12 bg-background p-6 text-foreground"
    >
      <Image
        src="/brand/thera-horizontal-white.svg"
        alt="thera"
        width={100}
        height={30}
        priority
      />
      <div
        aria-hidden
        className="relative h-px w-full max-w-md bg-linear-to-r from-transparent via-border to-transparent"
      >
        <span className="absolute -top-1.5 left-1/2 size-3 -translate-x-1/2 rounded-full bg-action shadow-[0_0_28px_8px_var(--color-action)]" />
      </div>
      <LoginCard hasError={hasError} />
    </main>
  );
}
