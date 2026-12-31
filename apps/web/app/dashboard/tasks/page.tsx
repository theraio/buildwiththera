import type { Metadata } from "next";
import FocusOnArrival from "~/app/dashboard/_components/focus-on-arrival";
import MyTasks from "./_components/my-tasks";

export const metadata: Metadata = { title: "My tasks" };

export default function MyTasksPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-10">
      <h1
        tabIndex={-1}
        className="text-lg font-semibold text-foreground outline-none"
      >
        My tasks
      </h1>
      <MyTasks />
      <FocusOnArrival />
    </main>
  );
}
