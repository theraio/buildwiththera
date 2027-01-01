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
import { useId, useMemo } from "react";
import { useSelectedTask } from "~/app/dashboard/_hooks/use-selected-task";
import TaskSheet from "~/app/dashboard/_components/task-sheet";
import { ConditionalContainer } from "~/components/ui";
import { useReducedMotion } from "~/hooks/use-reduced-motion";
import { useTaskBoard } from "~/app/dashboard/[slug]/tasks/_hooks/use-task-board";
import { getAnnouncements } from "~/app/dashboard/[slug]/tasks/_utils/get-announcements";
import BoardColumn from "~/app/dashboard/[slug]/tasks/_components/board-column";
import TaskListHeader from "~/app/dashboard/[slug]/tasks/_components/task-list-header";
import TaskListGroup from "~/app/dashboard/[slug]/tasks/_components/task-list-group";
import TaskDragPreview from "~/app/dashboard/[slug]/tasks/_components/task-drag-preview";
import { DRAG_INSTRUCTIONS } from "./constants";
import { listCollisionDetection } from "./utils";
import type { TaskBoardViewProps } from "./types";

export default function TaskBoardView({
  clientId,
  tasks,
  view,
}: TaskBoardViewProps) {
  const dndId = useId();
  const board = useTaskBoard(tasks);
  const reducedMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useSelectedTask();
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
      <ConditionalContainer conditional={Boolean(board.moveError)}>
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
      </ConditionalContainer>
      <p role="status" className="sr-only">
        {board.statusMessage}
      </p>
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={
          view === "list" ? listCollisionDetection : closestCorners
        }
        accessibility={{
          announcements,
          screenReaderInstructions: { draggable: DRAG_INSTRUCTIONS },
        }}
        onDragStart={board.handleDragStart}
        onDragOver={board.handleDragOver}
        onDragEnd={board.handleDragEnd}
        onDragCancel={board.handleDragCancel}
      >
        <ConditionalContainer conditional={view === "board"}>
          <div className="relative flex items-start gap-4 overflow-x-auto pb-4">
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
        </ConditionalContainer>
        <ConditionalContainer conditional={view === "list"}>
          {/* One header for every group; below md the whole list scrolls sideways as one. */}
          <div className="relative overflow-x-auto md:overflow-visible">
            <div className="flex min-w-[46rem] flex-col gap-6">
              <TaskListHeader />
              {TASK_STATUSES.map((status) => (
                <TaskListGroup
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
          </div>
        </ConditionalContainer>
        <DragOverlay dropAnimation={reducedMotion ? null : undefined}>
          <TaskDragPreview task={activeTask} view={view} />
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
