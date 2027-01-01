import type { Metadata } from "next";
import PageHeader from "~/app/dashboard/_components/page-header";
import ClientSettings from "../_components/client-settings";
import { getClient } from "../_services/get-client";

export async function generateMetadata({
  params,
}: PageProps<"/dashboard/[slug]/settings">): Promise<Metadata> {
  const { slug } = await params;
  const client = await getClient(slug);

  return { title: `Settings · ${client.name}` };
}

export default async function SettingsPage({
  params,
}: PageProps<"/dashboard/[slug]/settings">) {
  const { slug } = await params;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Settings"
        description="Client details, portal access and deletion."
      />
      <ClientSettings slug={slug} />
    </div>
  );
}
