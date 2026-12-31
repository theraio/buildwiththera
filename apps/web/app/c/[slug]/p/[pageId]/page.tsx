import type { Metadata } from "next";
import { getPortalPage } from "../../_services/get-portal-page";
import PortalPageView from "./_components/portal-page-view";

export async function generateMetadata({
  params,
}: PageProps<"/c/[slug]/p/[pageId]">): Promise<Metadata> {
  const { slug, pageId } = await params;
  const page = await getPortalPage(slug, pageId);

  return { title: page.title };
}

export default async function PortalSharedPage({
  params,
}: PageProps<"/c/[slug]/p/[pageId]">) {
  const { slug, pageId } = await params;
  const page = await getPortalPage(slug, pageId);

  return <PortalPageView slug={slug} page={page} />;
}
