import PortalGate from "./_components/portal-gate";
import { SIGNED_OUT_PARAM } from "./_constants/signed-out";

export default async function PortalPage({
  params,
  searchParams,
}: PageProps<"/c/[slug]">) {
  const { slug } = await params;
  const query = await searchParams;

  return (
    <PortalGate
      slug={slug}
      focusSignIn={query[SIGNED_OUT_PARAM] !== undefined}
    />
  );
}
