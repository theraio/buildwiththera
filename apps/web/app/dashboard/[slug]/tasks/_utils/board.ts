import { TASK_STATUSES, type TaskStatus } from "@thera/contracts/tasks";
import { arrayMove } from "@dnd-kit/sortable";
import type { TaskItem } from "~/app/dashboard/_types/task";
import type {
  BoardColumns,
  CardPlace,
} from "~/app/dashboard/[slug]/tasks/_types/board";

/**
 * Sorts tasks into the board's columns.
 *
 * @param tasks - The client's tasks, each column's already in order (as `task.list` gives them).
 * @returns The ids of each column's cards, in the order given.
 */
export function groupTasks(tasks: TaskItem[]): BoardColumns {
  const columns = Object.fromEntries(
    TASK_STATUSES.map((status) => [status, [] as string[]]),
  ) as BoardColumns;
  for (const task of tasks) columns[task.status].push(task.id);
  return columns;
}

/**
 * Finds the column an id belongs to: a card's own, or the column itself when the id is a column's
 * (what an empty column's drop area is called).
 *
 * @param columns - The board.
 * @param id - A card id or a column's status.
 * @returns The column, or `undefined` for an unknown id.
 */
export function findColumn(
  columns: BoardColumns,
  id: string,
): TaskStatus | undefined {
  if (id in columns) return id as TaskStatus;
  return TASK_STATUSES.find((status) => columns[status].includes(id));
}

/**
 * Finds where a card sits.
 *
 * @param columns - The board.
 * @param id - The card's id.
 * @returns Its column and index, or `undefined` if it isn't on the board.
 */
export function findCard(
  columns: BoardColumns,
  id: string,
): CardPlace | undefined {
  const status = TASK_STATUSES.find((column) => columns[column].includes(id));
  return status && { status, index: columns[status].indexOf(id) };
}

/**
 * Moves a card into the column of whatever it's being dragged over, next to it (or at the bottom
 * when it's over the column itself). Does nothing while it's over its own column: that's a
 * reorder, which `reorderColumn` settles when it's dropped.
 *
 * @param columns - The board.
 * @param activeId - The card being dragged.
 * @param overId - The card or column it's over.
 * @param isBelowOver - Whether the dragged card is past the middle of the one it's over.
 * @returns The board with the card in its new column (the same board when nothing changes).
 */
export function moveToColumn(
  columns: BoardColumns,
  activeId: string,
  overId: string,
  isBelowOver: boolean,
): BoardColumns {
  const from = findColumn(columns, activeId);
  const to = findColumn(columns, overId);
  if (!from || !to || from === to) return columns;

  const target = columns[to];
  const overIndex = target.indexOf(overId);
  const index =
    overIndex === -1 ? target.length : overIndex + (isBelowOver ? 1 : 0);

  return {
    ...columns,
    [from]: columns[from].filter((id) => id !== activeId),
    [to]: [...target.slice(0, index), activeId, ...target.slice(index)],
  };
}

/**
 * Puts a card where it was dropped within its own column.
 *
 * @param columns - The board.
 * @param activeId - The dragged card.
 * @param overId - The card it was dropped on.
 * @returns The board with the card at the other card's place (the same board when nothing changes).
 */
export function reorderColumn(
  columns: BoardColumns,
  activeId: string,
  overId: string,
): BoardColumns {
  const status = findColumn(columns, activeId);
  if (!status || status !== findColumn(columns, overId)) return columns;

  const from = columns[status].indexOf(activeId);
  const to = columns[status].indexOf(overId);
  if (to === -1 || from === to) return columns;

  return { ...columns, [status]: arrayMove(columns[status], from, to) };
}

/**
 * Puts a card at a place of the board, in its own column or another.
 *
 * @param columns - The board.
 * @param id - The card to move.
 * @param status - The column to put it in.
 * @param index - Where in that column (0 = top). Clamped to the column, so `Infinity` means the bottom.
 * @returns The board with the card in its new place (the same board for an unknown card).
 */
export function placeCard(
  columns: BoardColumns,
  id: string,
  status: TaskStatus,
  index: number,
): BoardColumns {
  const from = findCard(columns, id)?.status;
  if (!from) return columns;

  const without = {
    ...columns,
    [from]: columns[from].filter((it) => it !== id),
  };
  const target = without[status];
  const at = Math.min(Math.max(index, 0), target.length);

  return {
    ...without,
    [status]: [...target.slice(0, at), id, ...target.slice(at)],
  };
}
