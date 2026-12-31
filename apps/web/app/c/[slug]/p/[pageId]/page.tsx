import type { Metadata } from "next";
import { getPortalPage } from "~/app/c/[slug]/_services/get-portal-page";
import PortalPageView from "./_components/portal-page-view";
import type { PortalSharedPageProps } from "./_types/portal-shared-page-props";

export async function generateMetadata({
  params,
}: PortalSharedPageProps): Promise<Metadata> {
  const { slug, pageId } = await params;
  const page = await getPortalPage(slug, pageId);

  return { title: page.title };
}

export default async function PortalSharedPage({
  params,
}: PortalSharedPageProps) {
  const { slug, pageId } = await params;
  const page = await getPortalPage(slug, pageId);

  return <PortalPageView slug={slug} page={page} />;
}
