import PortalGate from "./_components/portal-gate";
import { SIGNED_OUT_PARAM } from "./_constants/signed-out";
import type { PortalPageProps } from "./_types/portal-page-props";

export default async function PortalPage({
  params,
  searchParams,
}: PortalPageProps) {
  const { slug } = await params;
  const query = await searchParams;
  const focusSignIn = query[SIGNED_OUT_PARAM] !== undefined;

  return <PortalGate slug={slug} focusSignIn={focusSignIn} />;
}
