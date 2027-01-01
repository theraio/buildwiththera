import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Client portal",
  robots: { index: false, follow: false },
};

export default function PortalLayout({ children }: LayoutProps<"/c/[slug]">) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-3xl flex-col items-center gap-8 px-6 pt-12">
        {/* Swapped by theme since the SVGs are single-colour. */}
        <Image
          src="/brand/thera-horizontal.svg"
          alt="thera"
          width={87}
          height={26}
          className="dark:hidden"
          priority
        />
        <Image
          src="/brand/thera-horizontal-white.svg"
          alt="thera"
          width={87}
          height={26}
          className="hidden dark:block"
          priority
        />
        {/* The landing's seed on its horizon. */}
        <div
          aria-hidden
          className="relative h-px w-full max-w-md bg-linear-to-r from-transparent via-border to-transparent"
        >
          <span className="absolute -top-1.5 left-1/2 size-3 -translate-x-1/2 rounded-full bg-action shadow-[0_0_28px_8px_var(--color-action)]" />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 pt-10 pb-12">
        {children}
      </main>
    </div>
  );
}
