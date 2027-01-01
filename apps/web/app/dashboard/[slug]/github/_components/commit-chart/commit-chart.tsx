import WeekBars from "./week-bars";
import WeekLabels from "./week-labels";
import WeekTable from "./week-table";
import type { CommitChartProps } from "./types";
import { getChartSummary } from "./utils";

export default function CommitChart({ weeks }: CommitChartProps) {
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="text-sm font-medium text-foreground">
        Commits per week
      </figcaption>
      <div
        role="img"
        aria-label={getChartSummary(weeks)}
        className="flex flex-col gap-1"
      >
        <WeekBars weeks={weeks} />
        <WeekLabels weeks={weeks} />
      </div>
      <WeekTable weeks={weeks} />
    </figure>
  );
}
