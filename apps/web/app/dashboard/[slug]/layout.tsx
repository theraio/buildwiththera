import type { Metadata } from "next";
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
  // An unknown slug 404s here; the sidebar shows this client's workspace section.
  await getClient(slug);

  return (
    <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
      {children}
    </main>
  );
}
