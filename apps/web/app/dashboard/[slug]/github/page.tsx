import type { Metadata } from "next";
import FocusOnArrival from "~/app/dashboard/_components/focus-on-arrival";
import { getClient } from "~/app/dashboard/[slug]/_services/get-client";
import PageHeader from "~/app/dashboard/_components/page-header";
import GithubPanel from "./_components/github-panel";

export async function generateMetadata({
  params,
}: PageProps<"/dashboard/[slug]/github">): Promise<Metadata> {
  const { slug } = await params;
  const client = await getClient(slug);

  return { title: `GitHub · ${client.name}` };
}

export default async function GithubPage({
  params,
}: PageProps<"/dashboard/[slug]/github">) {
  const { slug } = await params;
  const client = await getClient(slug);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="GitHub"
        description="Activity from the repositories linked to this client."
      />
      <GithubPanel clientId={client.id} />
      <FocusOnArrival />
    </div>
  );
}
