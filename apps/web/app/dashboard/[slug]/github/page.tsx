import type { Metadata } from "next";
import FocusOnArrival from "~/app/dashboard/_components/focus-on-arrival";
import { getClient } from "~/app/dashboard/[slug]/_services/get-client";
import { cn } from "~/utils/cn";
import { FOCUS_RING } from "~/utils/focus-ring";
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
        className={cn("text-lg font-semibold text-foreground", FOCUS_RING)}
      >
        GitHub
      </h1>
      <GithubPanel clientId={client.id} />
      <FocusOnArrival />
    </div>
  );
}
