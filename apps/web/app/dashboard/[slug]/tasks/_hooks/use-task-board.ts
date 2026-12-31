"use client";

import type {
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
} from "@dnd-kit/core";
import type { TaskStatus } from "@thera/contracts/tasks";
import { useEffect, useMemo, useRef, useState } from "react";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import { TASK_STATUS_LABELS } from "~/app/dashboard/_constants/tasks";
import { getErrorMessage } from "~/app/dashboard/_utils/get-error-message";
import type { TaskItem } from "~/app/dashboard/_types/task";
import type {
  BoardColumns,
  CardPlace,
} from "~/app/dashboard/[slug]/tasks/_types/board";
import {
  findCard,
  groupTasks,
  moveToColumn,
  placeCard,
  reorderColumn,
} from "~/app/dashboard/[slug]/tasks/_utils/board";

/** What to focus once the board has re-rendered: a card's grip, or its "Move" button. */
interface FocusTarget {
  id: string;
  control: "handle" | "menu";
}

/**
 * Drives the board's moves, by drag and drop and by each card's "Move" menu. While a card is
 * dragged, and until the server has answered for a move, the board shows a local copy of the
 * columns: the move looks instant and is undone (with a message) if the server refuses it.
 *
 * @param tasks - The client's tasks, in column order.
 * @returns The columns to show, the card being dragged, the last move's error and result, and the handlers.
 */
export function useTaskBoard(tasks: TaskItem[]) {
  const invalidate = useInvalidate();
  const serverColumns = useMemo(() => groupTasks(tasks), [tasks]);
  const tasksById = useMemo(
    () => new Map(tasks.map((task) => [task.id, task])),
    [tasks],
  );
  // Set while dragging and while moves are in flight; `null` shows what the server has.
  const [draft, setDraft] = useState<BoardColumns | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [moveError, setMoveError] = useState<string>();
  // Said in the board's live region after a move made from a card's menu.
  const [statusMessage, setStatusMessage] = useState("");
  const columns = draft ?? serverColumns;
  // The board as it was when the drag began, to tell a real move from a drop in place.
  const startRef = useRef<BoardColumns>(serverColumns);
  const inFlightRef = useRef(0);
  const focusRef = useRef<FocusTarget | null>(null);
  // Where focus was for the latest move: a refused move puts the card back, which remounts it.
  const lastMoveFocusRef = useRef<FocusTarget | null>(null);

  // A card that changed columns is a new element: put focus back on the control it had.
  useEffect(() => {
    const target = focusRef.current;
    if (!target) return;
    focusRef.current = null;
    document
      .querySelector<HTMLElement>(
        `[data-task-${target.control}="${target.id}"]`,
      )
      ?.focus();
  });

  /** One move has been answered; back to the server's board once none are waiting. */
  function settle() {
    inFlightRef.current = Math.max(0, inFlightRef.current - 1);
    if (inFlightRef.current === 0) setDraft(null);
  }

  const moveTask = trpc.task.move.useMutation({
    onSuccess: async () => {
      // The board stays as dropped until the refetch shows the same order.
      await invalidate(trpc.task.list);
      settle();
    },
    onError: async (error, input) => {
      const task = tasksById.get(input.id);
      setMoveError(
        `Couldn't move "${task?.title ?? "the task"}" to ${TASK_STATUS_LABELS[input.status]}. ${getErrorMessage(error.message)} It was put back.`,
      );
      // Rolls the board back right away; the refetch then makes sure it's the server's.
      focusRef.current = lastMoveFocusRef.current;
      setDraft(null);
      await invalidate(trpc.task.list);
      settle();
    },
  });

  /** Shows a move at once and asks the server for it. */
  function applyMove(result: BoardColumns, to: CardPlace, focus: FocusTarget) {
    focusRef.current = lastMoveFocusRef.current = focus;
    setDraft(result);
    inFlightRef.current += 1;
    moveTask.mutate({ id: focus.id, status: to.status, position: to.index });
  }

  /**
   * Moves a card from its menu, as the alternative to dragging it.
   *
   * @param id - The card.
   * @param status - The column to move it to.
   * @param index - Its place there (0 = top); `Infinity` for the bottom.
   */
  function moveCard(id: string, status: TaskStatus, index: number) {
    const from = findCard(columns, id);
    const result = placeCard(columns, id, status, index);
    const to = findCard(result, id);
    if (!from || !to) return;
    if (from.status === to.status && from.index === to.index) return;

    setMoveError(undefined);
    setStatusMessage(
      `Moved "${tasksById.get(id)?.title}" to ${TASK_STATUS_LABELS[to.status]}, position ${to.index + 1} of ${result[to.status].length}.`,
    );
    applyMove(result, to, { id, control: "menu" });
  }

  function handleDragStart({ active }: DragStartEvent) {
    setMoveError(undefined);
    setActiveId(String(active.id));
    startRef.current = columns;
    setDraft(columns);
  }

  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    const activeRect = active.rect.current.translated;
    const isBelowOver =
      activeRect !== null &&
      activeRect.top > over.rect.top + over.rect.height / 2;

    // Crossing columns remounts the card, which would drop keyboard focus mid-drag.
    focusRef.current = { id: String(active.id), control: "handle" };
    setDraft((current) =>
      moveToColumn(
        current ?? columns,
        String(active.id),
        String(over.id),
        isBelowOver,
      ),
    );
  }

  /** Ends a drag that changed nothing: the board goes back to what it was. */
  function dropInPlace(id: string) {
    focusRef.current = { id, control: "handle" };
    setActiveId(null);
    setDraft(inFlightRef.current > 0 ? startRef.current : null);
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    const id = String(active.id);
    if (!over) return dropInPlace(id);

    const result = reorderColumn(draft ?? columns, id, String(over.id));
    const from = findCard(startRef.current, id);
    const to = findCard(result, id);
    if (!to || (from?.status === to.status && from.index === to.index)) {
      return dropInPlace(id);
    }

    setActiveId(null);
    applyMove(result, to, { id, control: "handle" });
  }

  return {
    columns,
    tasksById,
    activeId,
    moveError,
    statusMessage,
    moveCard,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    handleDragCancel: () => dropInPlace(activeId ?? ""),
  };
}
