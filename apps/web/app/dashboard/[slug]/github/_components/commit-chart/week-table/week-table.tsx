import { cn } from "~/utils/cn";
import { FOCUS_RING } from "~/utils/focus-ring";
import { formatWeekLabel } from "~/app/dashboard/[slug]/github/_components/commit-chart/utils";
import type { WeekTableProps } from "./types";

export default function WeekTable({ weeks }: WeekTableProps) {
  return (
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
  );
}
