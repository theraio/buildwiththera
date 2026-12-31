"use client";

import { TASK_STATUSES } from "@thera/contracts/tasks";
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useId, useMemo, useState } from "react";
import TaskSheet from "~/app/dashboard/_components/task-sheet";
import { GripVerticalIcon } from "~/components/icons";
import { useReducedMotion } from "~/hooks/use-reduced-motion";
import { useTaskBoard } from "../../_hooks/use-task-board";
import { getAnnouncements } from "../../_utils/get-announcements";
import BoardColumn from "../board-column";
import TaskCard from "../task-card";
import { DRAG_INSTRUCTIONS } from "./constants";
import type { TaskBoardViewProps } from "./types";

export default function TaskBoardView({ clientId, tasks }: TaskBoardViewProps) {
  const dndId = useId();
  const board = useTaskBoard(tasks);
  const reducedMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string>();
  const sensors = useSensors(
    // A few pixels of travel first, so a click on the grip isn't a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const announcements = useMemo(
    () =>
      getAnnouncements({
        columns: board.columns,
        titles: Object.fromEntries(
          [...board.tasksById].map(([id, task]) => [id, task.title]),
        ),
      }),
    [board.columns, board.tasksById],
  );
  const activeTask = board.activeId
    ? board.tasksById.get(board.activeId)
    : undefined;

  return (
    <>
      {board.moveError && (
        <p
          role="alert"
          className="mb-4 flex items-start gap-2 text-sm text-foreground"
        >
          <span
            aria-hidden
            className="mt-1.5 size-1.5 shrink-0 rounded-full bg-destructive"
          />
          {board.moveError}
        </p>
      )}
      <p role="status" className="sr-only">
        {board.statusMessage}
      </p>
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCorners}
        accessibility={{
          announcements,
          screenReaderInstructions: { draggable: DRAG_INSTRUCTIONS },
        }}
        onDragStart={board.handleDragStart}
        onDragOver={board.handleDragOver}
        onDragEnd={board.handleDragEnd}
        onDragCancel={board.handleDragCancel}
      >
        <div className="flex items-start gap-4 overflow-x-auto pb-4">
          {TASK_STATUSES.map((status) => (
            <BoardColumn
              key={status}
              clientId={clientId}
              status={status}
              taskIds={board.columns[status]}
              tasksById={board.tasksById}
              onOpenTask={setSelectedId}
              onMoveTask={board.moveCard}
            />
          ))}
        </div>
        {/* The copy that follows the pointer repeats the card: hidden from assistive tech. */}
        <DragOverlay dropAnimation={reducedMotion ? null : undefined}>
          {activeTask && (
            <div aria-hidden>
              <TaskCard
                task={activeTask}
                state="overlay"
                handle={
                  <span className="grid w-8 place-items-center text-muted-foreground">
                    <GripVerticalIcon className="size-4" />
                  </span>
                }
              />
            </div>
          )}
        </DragOverlay>
      </DndContext>
      <TaskSheet
        task={selectedId ? board.tasksById.get(selectedId) : undefined}
        onOpenChange={(open) => {
          if (!open) setSelectedId(undefined);
        }}
      />
    </>
  );
}
