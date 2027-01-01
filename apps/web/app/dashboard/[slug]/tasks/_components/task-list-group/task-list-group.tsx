import { useId } from "react";
import { ConditionalContainer } from "~/components/ui";
import { TASK_STATUS_LABELS } from "~/app/dashboard/_constants/tasks";
import TaskStatusDot from "~/app/dashboard/_components/task-status-dot";
import TaskListRow from "~/app/dashboard/[slug]/tasks/_components/task-list-row";
import type { TaskListGroupProps } from "./types";

export default function TaskListGroup({
  status,
  tasks,
  onOpenTask,
  addTask,
}: TaskListGroupProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2
        id={headingId}
        className="flex items-center gap-2 px-1 text-sm font-semibold text-foreground"
      >
        <TaskStatusDot status={status} />
        {TASK_STATUS_LABELS[status]}
        <span className="text-xs font-normal text-muted-foreground tabular-nums">
          {tasks.length}
          <span className="sr-only">
            {tasks.length === 1 ? " task" : " tasks"}
          </span>
        </span>
      </h2>
      <ConditionalContainer conditional={tasks.length > 0}>
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {tasks.map((task) => (
            <TaskListRow key={task.id} task={task} onOpen={onOpenTask} />
          ))}
        </ul>
      </ConditionalContainer>
      <div className="px-1">{addTask}</div>
    </section>
  );
}
