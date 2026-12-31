import type { Metadata } from "next";
import type { ReactNode } from "react";

// Private: clients' pages never belong in search results or link previews.
export const metadata: Metadata = {
  title: "Client portal",
  robots: { index: false, follow: false },
};

export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 py-12">
        {children}
      </main>
    </div>
  );
}
