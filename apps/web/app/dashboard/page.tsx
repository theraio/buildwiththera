import type { Metadata } from "next";
import FocusOnArrival from "./_components/focus-on-arrival";
import ClientList from "./_components/client-list";
import NewClientDialog from "./_components/new-client-dialog";
import PageHeader from "./_components/page-header";

export const metadata: Metadata = { title: "Clients" };

export default function DashboardPage() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10"
    >
      <PageHeader
        title="Clients"
        description="Open a client to manage its pages, tasks and portal access."
        actions={<NewClientDialog />}
      />
      <ClientList />
      <FocusOnArrival />
    </main>
  );
}
