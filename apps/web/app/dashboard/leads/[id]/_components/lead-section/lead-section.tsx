import { ConditionalContainer } from "~/components/ui";
import type { LeadSectionProps } from "./types";

export default function LeadSection({ title, text, note }: LeadSectionProps) {
  return (
    <ConditionalContainer conditional={Boolean(text)}>
      <section className="flex flex-col gap-1.5">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        <p className="max-w-prose text-sm whitespace-pre-line text-muted-foreground">
          {text}
        </p>
        <ConditionalContainer conditional={Boolean(note)}>
          <p className="max-w-prose text-sm whitespace-pre-line text-muted-foreground">
            {note}
          </p>
        </ConditionalContainer>
      </section>
    </ConditionalContainer>
  );
}
