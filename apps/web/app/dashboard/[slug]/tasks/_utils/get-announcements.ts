import type { Announcements } from "@dnd-kit/core";
import { TASK_STATUS_LABELS } from "~/app/dashboard/_constants/tasks";
import type { BoardColumns } from "../_types/board";
import { findCard, findColumn, reorderColumn } from "./board";

interface AnnouncementsOptions {
  /** The board as it's on screen right now. */
  columns: BoardColumns;
  /** Each card's title, by id. */
  titles: Record<string, string>;
}

/**
 * Builds what screen readers hear while a card is dragged: titles and column names, not ids.
 *
 * @param options - The board on screen and the cards' titles.
 * @returns dnd-kit's announcements.
 */
export function getAnnouncements({
  columns,
  titles,
}: AnnouncementsOptions): Announcements {
  const name = (id: string) => `task "${titles[id] ?? "unknown"}"`;
  const describe = (board: BoardColumns, id: string) => {
    const place = findCard(board, id);
    if (!place) return "";
    const label = TASK_STATUS_LABELS[place.status];
    return `${label}, position ${place.index + 1} of ${board[place.status].length}`;
  };

  return {
    onDragStart({ active }) {
      return `Picked up ${name(String(active.id))} from ${describe(columns, String(active.id))}.`;
    },
    onDragOver({ active, over }) {
      if (!over) return `${name(String(active.id))} is not over a column.`;
      const overId = String(over.id);
      // Over its own slot says nothing new, and would drown out "Picked up" right after it.
      if (overId === String(active.id)) return undefined;
      const status = findColumn(columns, overId);
      if (!status) return undefined;

      return overId === status
        ? `${name(String(active.id))} is over the ${TASK_STATUS_LABELS[status]} column.`
        : `${name(String(active.id))} is over ${name(overId)}, in ${describe(columns, overId)}.`;
    },
    onDragEnd({ active, over }) {
      const id = String(active.id);
      if (!over) {
        return `${name(id)} was dropped outside the columns and stays in ${describe(columns, id)}.`;
      }
      // What the drop will leave: a drop within a column only reorders it now.
      const result = reorderColumn(columns, id, String(over.id));
      return `${name(id)} was dropped in ${describe(result, id)}.`;
    },
    onDragCancel({ active }) {
      return `Moving ${name(String(active.id))} was cancelled. It goes back to where it was.`;
    },
  };
}
