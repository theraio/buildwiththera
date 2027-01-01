import { redirect } from "next/navigation";
import PageHeader from "~/app/dashboard/_components/page-header";
import { createServerClient } from "~/widgets/trpc";
import { getPagePath } from "../_utils/paths";
import { getClient } from "./_services/get-client";
import { buildPageTree } from "./_utils/build-page-tree";

export default async function WorkspacePage({
  params,
}: PageProps<"/dashboard/[slug]">) {
  const { slug } = await params;
  const client = await getClient(slug);
  const trpc = await createServerClient();

  const [firstPage] = buildPageTree(
    await trpc.page.tree.query({ clientId: client.id }),
  );
  if (firstPage) redirect(getPagePath(slug, firstPage.id));

  return (
    <PageHeader
      title={client.name}
      description="This workspace has no pages yet. Create one with New page in the sidebar."
    />
  );
}
