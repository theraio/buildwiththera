import type { Metadata } from "next";
import FocusOnArrival from "~/app/dashboard/_components/focus-on-arrival";
import PageHeader from "~/app/dashboard/_components/page-header";
import LeadList from "./_components/lead-list";

export const metadata: Metadata = { title: "Leads" };

export default function LeadsPage() {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10"
    >
      <PageHeader
        title="Leads"
        description="Businesses researched for you. Open one to review it and start a workspace."
      />
      <LeadList />
      <FocusOnArrival />
    </main>
  );
}
