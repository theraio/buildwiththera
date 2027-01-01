import { ConditionalContainer } from "~/components/ui";
import type { PageHeaderProps } from "./types";

export default function PageHeader({
  title,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="flex min-w-0 flex-col gap-1.5">
        {/* Focusable so FocusOnArrival can land keyboard users here. */}
        <h1
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight text-balance text-foreground outline-none md:text-3xl"
        >
          {title}
        </h1>
        <ConditionalContainer conditional={Boolean(description)}>
          <p className="max-w-prose text-sm text-muted-foreground">
            {description}
          </p>
        </ConditionalContainer>
      </div>
      <ConditionalContainer conditional={Boolean(actions)}>
        <div className="flex shrink-0 items-center gap-3">{actions}</div>
      </ConditionalContainer>
    </header>
  );
}
