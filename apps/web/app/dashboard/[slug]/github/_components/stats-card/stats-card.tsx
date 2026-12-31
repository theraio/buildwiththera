import { useId } from "react";
import { getErrorMessage } from "~/utils/error-message";
import CommitChart from "../commit-chart";
import MetricTiles from "../metric-tiles";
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
          // Wraps anywhere, so a long repository name never hides behind an ellipsis.
          className="min-w-0 text-base font-semibold break-all text-foreground"
        >
          {title}
        </h3>
        {action}
      </div>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
      {status === "error" && (
        // The message is set in `foreground`; the dot only marks it, so it never relies on colour alone.
        <p
          role="alert"
          className="flex items-start gap-2 text-sm text-foreground"
        >
          <span
            aria-hidden
            className="mt-1.5 size-1.5 shrink-0 rounded-full bg-destructive"
          />
          {getErrorMessage(error ?? undefined)}
        </p>
      )}
      {warning && (
        <p className="flex items-start gap-2 text-sm text-foreground">
          <span
            aria-hidden
            className="mt-1.5 size-1.5 shrink-0 rounded-full bg-destructive"
          />
          <span>Some figures are unavailable. {getErrorMessage(warning)}</span>
        </p>
      )}
      {metrics && <MetricTiles metrics={metrics} />}
      {metrics?.weeks && <CommitChart weeks={metrics.weeks} />}
      {status === "computing" && (
        <p role="status" className="text-sm text-muted-foreground">
          GitHub is still computing this repository&apos;s commit history. The
          chart appears when it is ready; check back in a minute.
        </p>
      )}
    </section>
  );
}
