import type { Metadata } from "next";
import FocusOnArrival from "../../../_components/focus-on-arrival";
import { getClientPage } from "../../_services/get-client-page";

export async function generateMetadata({
  params,
}: PageProps<"/dashboard/[slug]/p/[pageId]">): Promise<Metadata> {
  const { slug, pageId } = await params;
  const { client, page } = await getClientPage(slug, pageId);

  return { title: `${page.title} · ${client.name}` };
}

export default async function PagePlaceholder({
  params,
}: PageProps<"/dashboard/[slug]/p/[pageId]">) {
  const { slug, pageId } = await params;
  const { page } = await getClientPage(slug, pageId);

  // The editor arrives with the next subtask; until then the page shows its title.
  return (
    <>
      <h1
        tabIndex={-1}
        className="text-lg font-semibold text-foreground outline-none"
      >
        {page.title}
      </h1>
      <FocusOnArrival />
    </>
  );
}
