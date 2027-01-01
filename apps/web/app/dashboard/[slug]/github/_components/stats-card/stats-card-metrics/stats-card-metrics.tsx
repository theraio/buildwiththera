import CommitChart from "~/app/dashboard/[slug]/github/_components/commit-chart";
import MetricTiles from "~/app/dashboard/[slug]/github/_components/metric-tiles";
import { ConditionalContainer } from "~/components/ui";
import type { StatsCardMetricsProps } from "./types";

export default function StatsCardMetrics({ metrics }: StatsCardMetricsProps) {
  if (!metrics) return null;

  return (
    <>
      <MetricTiles metrics={metrics} />
      <ConditionalContainer conditional={Boolean(metrics.weeks)}>
        <CommitChart weeks={metrics.weeks ?? []} />
      </ConditionalContainer>
    </>
  );
}
