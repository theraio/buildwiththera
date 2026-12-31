"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { FOCUS_RING_INSET } from "~/app/dashboard/_constants/focus-ring";
import { GripVerticalIcon } from "~/components/icons";
import { cn } from "~/utils/cn";
import TaskCard from "~/app/dashboard/[slug]/tasks/_components/task-card";
import TaskMoveMenu from "~/app/dashboard/[slug]/tasks/_components/task-move-menu";
import type { SortableTaskCardProps } from "./types";

export default function SortableTaskCard({
  task,
  index,
  count,
  onOpen,
  onMove,
}: SortableTaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  return (
    <li
      ref={setNodeRef}
      className="motion-reduce:transition-none!"
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <TaskCard
        task={task}
        onOpen={onOpen}
        menu={
          <TaskMoveMenu
            taskId={task.id}
            title={task.title}
            status={task.status}
            index={index}
            count={count}
            onMove={onMove}
          />
        }
        state={isDragging ? "placeholder" : "idle"}
        handle={
          // The only drag activator, for pointer and keyboard alike: the title stays a plain
          // button, so a click opens the sheet and Enter/Space never start a drag by accident.
          <button
            ref={setActivatorNodeRef}
            type="button"
            data-task-handle={task.id}
            aria-label={`Move task: ${task.title}`}
            className={cn(
              "grid w-8 shrink-0 cursor-grab touch-none place-items-center rounded-l-xl text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              FOCUS_RING_INSET,
            )}
            {...attributes}
            {...listeners}
          >
            <GripVerticalIcon className="size-4" />
          </button>
        }
      />
    </li>
  );
}
