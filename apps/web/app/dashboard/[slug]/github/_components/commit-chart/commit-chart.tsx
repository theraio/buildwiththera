import { FOCUS_RING } from "~/utils/focus-ring";
import { cn } from "~/utils/cn";
import { BAR_AREA_PX } from "./constants";
import type { CommitChartProps } from "./types";
import { formatWeekLabel, getBarHeight, getChartSummary } from "./utils";

export default function CommitChart({ weeks }: CommitChartProps) {
  const max = Math.max(0, ...weeks.map((week) => week.commits));

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="text-sm font-medium text-foreground">
        Commits per week
      </figcaption>
      {/* One picture for assistive tech: the table below holds the numbers. */}
      <div
        role="img"
        aria-label={getChartSummary(weeks)}
        className="flex flex-col gap-1"
      >
        <div
          className="flex items-end gap-1 border-b border-border"
          style={{ height: BAR_AREA_PX + 24 }}
        >
          {weeks.map((week) => (
            <div
              key={week.weekStart}
              className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1"
            >
              <span className="text-xs text-muted-foreground tabular-nums">
                {week.commits}
              </span>
              {/* The bar and its value, both against the same zero baseline. */}
              <div
                className="w-full rounded-t-sm bg-primary"
                style={{ height: getBarHeight(week.commits, max) }}
              />
            </div>
          ))}
        </div>
        <div className="flex gap-1">
          {weeks.map((week, index) => (
            <span
              key={week.weekStart}
              className="flex min-w-0 flex-1 justify-center text-xs whitespace-nowrap text-muted-foreground"
            >
              {/* Every other week, ending with the current one, so the labels never touch. */}
              {(weeks.length - 1 - index) % 2 === 0
                ? formatWeekLabel(week.weekStart)
                : null}
            </span>
          ))}
        </div>
      </div>
      <details className="text-sm">
        <summary
          className={cn(
            "w-fit cursor-pointer rounded-md py-1 text-muted-foreground hover:text-foreground",
            FOCUS_RING,
          )}
        >
          View as a table
        </summary>
        <table className="mt-2 w-full max-w-sm text-left">
          <caption className="sr-only">Commits per week</caption>
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th scope="col" className="py-1 font-medium">
                Week starting
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                Commits
              </th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={week.weekStart} className="border-b border-border">
                <th scope="row" className="py-1 font-normal">
                  {formatWeekLabel(week.weekStart)}
                </th>
                <td className="py-1 text-right tabular-nums">{week.commits}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
