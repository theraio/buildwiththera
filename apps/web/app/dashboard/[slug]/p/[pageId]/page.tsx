import type { Metadata } from "next";
import FocusOnArrival from "../../../_components/focus-on-arrival";
import { getClientPage } from "../../_services/get-client-page";
import PageEditor from "./_components/page-editor";
import PageHeading from "./_components/page-heading";
import PageTitleProvider from "./_components/page-title-provider";

export async function generateMetadata({
  params,
}: PageProps<"/dashboard/[slug]/p/[pageId]">): Promise<Metadata> {
  const { slug, pageId } = await params;
  const { client, page } = await getClientPage(slug, pageId);

  return { title: `${page.title} · ${client.name}` };
}

export default async function PageEditorPage({
  params,
}: PageProps<"/dashboard/[slug]/p/[pageId]">) {
  const { slug, pageId } = await params;
  // Checks the page belongs to this client (404 otherwise) and gives the heading its text.
  const { client, page } = await getClientPage(slug, pageId);

  return (
    <PageTitleProvider initialTitle={page.title} clientName={client.name}>
      {/* Server-rendered with the saved title, so it exists when FocusOnArrival looks for it. */}
      <PageHeading />
      <FocusOnArrival />
      <PageEditor pageId={pageId} />
    </PageTitleProvider>
  );
}
