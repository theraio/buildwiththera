import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { ROUTES } from "~/app/_constants/routes";
import { getOAuthQuery, toSearchString } from "~/utils/oauth-query";
import { getSessionUser } from "~/utils/session";
import ConsentCard from "./_components/consent-card";
import { getOAuthClientName } from "./_services/get-oauth-client-name";

export const metadata: Metadata = {
  title: "Allow access",
  robots: { index: false, follow: false },
};

export default async function ConsentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const search = toSearchString(params);
  // Only the provider's redirect carries the signed query; opening the page by hand has nothing to grant.
  if (!getOAuthQuery(search)) redirect(ROUTES.DASHBOARD);

  // Back to sign-in with the same query, so the provider resumes the authorization afterwards.
  const userSession = await getSessionUser();
  if (!userSession) redirect(`${ROUTES.LOGIN}?${search}`);

  const query = new URLSearchParams(search);
  const scopes = (query.get("scope") ?? "").split(" ").filter(Boolean);
  const clientName = await getOAuthClientName(query.get("client_id") ?? "");

  return (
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
      <ConsentCard clientName={clientName} scopes={scopes} />
    </main>
  );
}
