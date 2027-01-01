import {
  BAR_AREA_PX,
  VALUE_LABEL_PX,
} from "~/app/dashboard/[slug]/github/_components/commit-chart/constants";
import { getBarHeight } from "~/app/dashboard/[slug]/github/_components/commit-chart/utils";
import type { WeekBarsProps } from "./types";

export default function WeekBars({ weeks }: WeekBarsProps) {
  const max = Math.max(0, ...weeks.map((week) => week.commits));

  return (
    <div
      className="flex items-end gap-1 border-b border-border"
      style={{ height: BAR_AREA_PX + VALUE_LABEL_PX }}
    >
      {weeks.map((week) => (
        <div
          key={week.weekStart}
          className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1"
        >
          <span className="text-xs text-muted-foreground tabular-nums">
            {week.commits}
          </span>
          <div
            className="w-full rounded-t-sm bg-primary"
            style={{ height: getBarHeight(week.commits, max) }}
          />
        </div>
      ))}
    </div>
  );
}
