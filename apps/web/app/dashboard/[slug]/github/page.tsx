import type { Metadata } from "next";
import { FOCUS_RING } from "~/utils/focus-ring";
import FocusOnArrival from "../../_components/focus-on-arrival";
import { getClient } from "../_services/get-client";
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
    <div className="flex flex-col gap-6">
      <h1
        tabIndex={-1}
        className={`text-lg font-semibold text-foreground ${FOCUS_RING}`}
      >
        GitHub
      </h1>
      <GithubPanel clientId={client.id} />
      <FocusOnArrival />
    </div>
  );
}
