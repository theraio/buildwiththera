"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVerticalIcon } from "~/components/icons";
import { cn } from "~/utils/cn";
import { FOCUS_RING_INSET } from "~/utils/focus-ring";
import TaskListRow from "~/app/dashboard/[slug]/tasks/_components/task-list-row";
import TaskMoveMenu from "~/app/dashboard/[slug]/tasks/_components/task-move-menu";
import type { SortableTaskRowProps } from "./types";

export default function SortableTaskRow({
  task,
  index,
  count,
  onOpen,
  onMove,
}: SortableTaskRowProps) {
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
      <TaskListRow
        task={task}
        onOpen={onOpen}
        state={isDragging ? "placeholder" : "idle"}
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
        handle={
          // The only drag activator, as on the board's cards: the title stays a plain button.
          <button
            ref={setActivatorNodeRef}
            type="button"
            data-task-handle={task.id}
            aria-label={`Move task: ${task.title}`}
            className={cn(
              "grid w-8 shrink-0 cursor-grab touch-none place-items-center text-muted-foreground hover:bg-accent hover:text-accent-foreground",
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
