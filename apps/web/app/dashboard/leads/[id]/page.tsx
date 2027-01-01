import type { Metadata } from "next";
import FocusOnArrival from "~/app/dashboard/_components/focus-on-arrival";
import LeadDetail from "./_components/lead-detail";

export const metadata: Metadata = { title: "Lead" };

export default async function LeadPage({
  params,
}: PageProps<"/dashboard/leads/[id]">) {
  const { id } = await params;

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10"
    >
      <LeadDetail id={id} />
      <FocusOnArrival />
    </main>
  );
}
