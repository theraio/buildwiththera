"use client";

import { useState } from "react";
import { useSelectedTask } from "~/app/dashboard/_hooks/use-selected-task";
import TaskSheet from "~/app/dashboard/_components/task-sheet";
import { getErrorMessage } from "~/utils/error-message";
import { trpc } from "~/widgets/trpc/client";
import { groupTasksByDue } from "~/app/dashboard/tasks/_utils/group-tasks-by-due";
import TaskGroup from "~/app/dashboard/tasks/_components/task-group";

export default function MyTasks() {
  const { data: tasks, isPending, error } = trpc.task.list.useQuery({});
  const [selectedId, setSelectedId] = useSelectedTask();
  // Read once on mount: the groups are for the day the page was opened on.
  const [now] = useState(() => new Date());

  if (isPending) {
    return (
      <div
        role="status"
        className="flex flex-col gap-px overflow-hidden rounded-2xl border border-border"
      >
        <span className="sr-only">Loading tasks</span>
        {[0, 1, 2].map((row) => (
          <div key={row} className="h-14 animate-pulse bg-muted" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <p role="alert" className="text-sm text-foreground">
        {getErrorMessage(error.message)}
      </p>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center gap-1 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
        <p className="text-sm font-semibold text-foreground">
          Nothing left to do
        </p>
        <p className="text-sm text-muted-foreground">
          Tasks that aren&apos;t done show up here, across all clients.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-8">
        {groupTasksByDue(tasks, now)
          .filter((group) => group.tasks.length > 0)
          .map((group) => (
            <TaskGroup
              key={group.key}
              group={group}
              onOpenTask={setSelectedId}
            />
          ))}
      </div>
      <TaskSheet
        task={tasks.find((task) => task.id === selectedId)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(undefined);
        }}
      />
    </>
  );
}
