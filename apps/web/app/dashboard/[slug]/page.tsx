import { redirect } from "next/navigation";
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

  // A new client opens on its first page: the onboarding one.
  const [firstPage] = buildPageTree(
    await trpc.page.tree.query({ clientId: client.id }),
  );
  if (firstPage) redirect(getPagePath(slug, firstPage.id));

  return (
    <>
      <h1 className="text-lg font-semibold text-foreground">{client.name}</h1>
      <p className="text-sm text-muted-foreground">
        This workspace has no pages yet.
      </p>
    </>
  );
}
