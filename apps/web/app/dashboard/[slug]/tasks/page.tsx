import type { Metadata } from "next";
import FocusOnArrival from "~/app/dashboard/_components/focus-on-arrival";
import { getClient } from "~/app/dashboard/[slug]/_services/get-client";
import PageHeader from "~/app/dashboard/_components/page-header";
import TaskBoard from "./_components/task-board";

export async function generateMetadata({
  params,
}: PageProps<"/dashboard/[slug]/tasks">): Promise<Metadata> {
  const { slug } = await params;
  const client = await getClient(slug);

  return { title: `Tasks · ${client.name}` };
}

export default async function TasksPage({
  params,
}: PageProps<"/dashboard/[slug]/tasks">) {
  const { slug } = await params;
  const client = await getClient(slug);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Tasks"
        description="Drag cards between columns, or use a card's menu to move it."
      />
      <TaskBoard clientId={client.id} />
      <FocusOnArrival />
    </div>
  );
}
