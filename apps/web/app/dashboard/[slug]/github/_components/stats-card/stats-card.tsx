import { useId } from "react";
import { ConditionalContainer } from "~/components/ui";
import { getErrorMessage } from "~/utils/error-message";
import StatsCardMetrics from "./stats-card-metrics";
import StatsNotice from "./stats-notice";
import type { StatsCardProps } from "./types";

export default function StatsCard({
  title,
  status,
  error,
  warning,
  metrics,
  note,
  action,
}: StatsCardProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6"
    >
      <div className="flex items-center justify-between gap-4">
        <h3
          id={headingId}
          className="min-w-0 text-base font-semibold break-all text-foreground"
        >
          {title}
        </h3>
        {action}
      </div>
      <ConditionalContainer conditional={Boolean(note)}>
        <p className="text-xs text-muted-foreground">{note}</p>
      </ConditionalContainer>
      <ConditionalContainer conditional={status === "error"}>
        <StatsNotice role="alert">
          {getErrorMessage(error ?? undefined)}
        </StatsNotice>
      </ConditionalContainer>
      <ConditionalContainer conditional={Boolean(warning)}>
        <StatsNotice>
          Some figures are unavailable. {getErrorMessage(warning ?? undefined)}
        </StatsNotice>
      </ConditionalContainer>
      <StatsCardMetrics metrics={metrics} />
      <ConditionalContainer conditional={status === "computing"}>
        <p role="status" className="text-sm text-muted-foreground">
          GitHub is still computing this repository&apos;s commit history. The
          chart appears when it is ready; check back in a minute.
        </p>
      </ConditionalContainer>
    </section>
  );
}
