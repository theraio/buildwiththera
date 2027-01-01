import { ConditionalContainer } from "~/components/ui";
import {
  formatWeekLabel,
  isLabelledWeek,
} from "~/app/dashboard/[slug]/github/_components/commit-chart/utils";
import type { WeekLabelsProps } from "./types";

export default function WeekLabels({ weeks }: WeekLabelsProps) {
  return (
    <div className="flex gap-1">
      {weeks.map((week, index) => (
        <span
          key={week.weekStart}
          className="flex min-w-0 flex-1 justify-center text-xs whitespace-nowrap text-muted-foreground"
        >
          <ConditionalContainer
            conditional={isLabelledWeek(index, weeks.length)}
          >
            {formatWeekLabel(week.weekStart)}
          </ConditionalContainer>
        </span>
      ))}
    </div>
  );
}
