import type { Metadata } from "next";
import FocusOnArrival from "./_components/focus-on-arrival";
import ClientList from "./_components/client-list";
import NewClientDialog from "./_components/new-client-dialog";

export const metadata: Metadata = { title: "Clients" };

export default function DashboardPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-10">
      <div className="flex items-center justify-between gap-4">
        <h1
          tabIndex={-1}
          className="text-lg font-semibold text-foreground outline-none"
        >
          Clients
        </h1>
        <NewClientDialog />
      </div>
      <ClientList />
      <FocusOnArrival />
    </main>
  );
}
