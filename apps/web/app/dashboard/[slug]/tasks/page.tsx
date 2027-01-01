import type { Metadata } from "next";
import FocusOnArrival from "~/app/dashboard/_components/focus-on-arrival";
import { getClient } from "~/app/dashboard/[slug]/_services/get-client";
import PageHeader from "~/app/dashboard/_components/page-header";
import { getTasksPath } from "~/app/dashboard/_utils/paths";
import TaskBoard from "./_components/task-board";
import TaskViewToggle from "./_components/task-view-toggle";
import { getTaskView } from "./_utils/get-task-view";

export async function generateMetadata({
  params,
}: PageProps<"/dashboard/[slug]/tasks">): Promise<Metadata> {
  const { slug } = await params;
  const client = await getClient(slug);

  return { title: `Tasks · ${client.name}` };
}

export default async function TasksPage({
  params,
  searchParams,
}: PageProps<"/dashboard/[slug]/tasks">) {
  const { slug } = await params;
  const view = getTaskView((await searchParams).view);
  const client = await getClient(slug);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Tasks"
        description={
          view === "list"
            ? "Change a task's status or priority right in its row; open it for the rest."
            : "Drag cards between columns, or use a card's menu to move it."
        }
        actions={<TaskViewToggle tasksPath={getTasksPath(slug)} view={view} />}
      />
      <TaskBoard clientId={client.id} view={view} />
      <FocusOnArrival />
    </div>
  );
}
