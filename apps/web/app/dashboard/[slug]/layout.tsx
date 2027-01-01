import type { Metadata } from "next";
import WorkspaceSidebar from "./_components/workspace-sidebar";
import { getClient } from "./_services/get-client";

export async function generateMetadata({
  params,
}: LayoutProps<"/dashboard/[slug]">): Promise<Metadata> {
  const { slug } = await params;

  return { title: (await getClient(slug)).name };
}

export default async function WorkspaceLayout({
  children,
  params,
}: LayoutProps<"/dashboard/[slug]">) {
  const { slug } = await params;
  const client = await getClient(slug);

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <WorkspaceSidebar slug={slug} initialClient={client} />
      <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
        {children}
      </main>
    </div>
  );
}
