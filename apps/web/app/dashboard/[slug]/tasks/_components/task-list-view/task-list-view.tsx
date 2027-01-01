"use client";

import { TASK_STATUSES } from "@thera/contracts/tasks";
import { useSelectedTask } from "~/app/dashboard/_hooks/use-selected-task";
import TaskSheet from "~/app/dashboard/_components/task-sheet";
import AddTaskForm from "~/app/dashboard/[slug]/tasks/_components/add-task-form";
import TaskListGroup from "~/app/dashboard/[slug]/tasks/_components/task-list-group";
import type { TaskListViewProps } from "./types";

export default function TaskListView({ clientId, tasks }: TaskListViewProps) {
  const [selectedId, setSelectedId] = useSelectedTask();

  function handleOpenChange(open: boolean) {
    if (!open) setSelectedId(undefined);
  }

  return (
    <div className="flex flex-col gap-8">
      {TASK_STATUSES.map((status) => (
        <TaskListGroup
          key={status}
          status={status}
          tasks={tasks.filter((task) => task.status === status)}
          onOpenTask={setSelectedId}
          addTask={<AddTaskForm clientId={clientId} status={status} />}
        />
      ))}
      <TaskSheet
        task={tasks.find((task) => task.id === selectedId)}
        onOpenChange={handleOpenChange}
      />
    </div>
  );
}
