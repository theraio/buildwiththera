import { useId } from "react";
import { DUE_GROUP_LABELS } from "~/app/dashboard/tasks/_constants/due-groups";
import TaskRow from "~/app/dashboard/tasks/_components/task-row";
import type { TaskGroupProps } from "./types";

export default function TaskGroup({ group, onOpenTask }: TaskGroupProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2
        id={headingId}
        className="flex items-baseline gap-2 text-sm font-semibold text-foreground"
      >
        {DUE_GROUP_LABELS[group.key]}
        <span className="text-xs font-normal text-muted-foreground">
          {group.tasks.length}
          <span className="sr-only">
            {group.tasks.length === 1 ? " task" : " tasks"}
          </span>
        </span>
      </h2>
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {group.tasks.map((task) => (
          <TaskRow key={task.id} task={task} onOpen={onOpenTask} />
        ))}
      </ul>
    </section>
  );
}
