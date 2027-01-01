import { ConditionalContainer } from "~/components/ui";
import { cn } from "~/utils/cn";
import type { StatTileProps } from "./types";

export default function StatTile({
  label,
  value,
  valueLabel,
  muted,
  detail,
}: StatTileProps) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-border bg-card p-4">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "font-semibold tabular-nums",
          muted
            ? "text-base text-muted-foreground"
            : "text-2xl text-foreground",
        )}
      >
        <ConditionalContainer conditional={Boolean(valueLabel)}>
          <span aria-hidden>{value}</span>
          <span className="sr-only">{valueLabel}</span>
        </ConditionalContainer>
        <ConditionalContainer conditional={!valueLabel}>
          {value}
        </ConditionalContainer>
      </dd>
      <ConditionalContainer conditional={Boolean(detail)}>
        <dd className="text-xs text-muted-foreground">{detail}</dd>
      </ConditionalContainer>
    </div>
  );
}
