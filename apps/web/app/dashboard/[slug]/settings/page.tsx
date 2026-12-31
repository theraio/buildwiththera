import type { Metadata } from "next";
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
    <div className="flex flex-col gap-6">
      <h1 className="text-lg font-semibold text-foreground">Settings</h1>
      <ClientSettings slug={slug} />
    </div>
  );
}
