import type { Metadata } from "next";
import FocusOnArrival from "~/app/dashboard/_components/focus-on-arrival";
import { getClient } from "~/app/dashboard/[slug]/_services/get-client";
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
    <div className="flex flex-col gap-6">
      <h1
        tabIndex={-1}
        className="text-lg font-semibold text-foreground outline-none"
      >
        Tasks
      </h1>
      <TaskBoard clientId={client.id} />
      <FocusOnArrival />
    </div>
  );
}
