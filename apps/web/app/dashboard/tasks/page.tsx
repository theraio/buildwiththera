import type { Metadata } from "next";
import FocusOnArrival from "~/app/dashboard/_components/focus-on-arrival";
import PageHeader from "~/app/dashboard/_components/page-header";
import MyTasks from "./_components/my-tasks";

export const metadata: Metadata = { title: "My tasks" };

export default function MyTasksPage() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10"
    >
      <PageHeader
        title="My tasks"
        description="Your tasks across every client, grouped by due date."
      />
      <MyTasks />
      <FocusOnArrival />
    </main>
  );
}
