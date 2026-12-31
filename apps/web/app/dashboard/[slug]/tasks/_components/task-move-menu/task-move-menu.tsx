"use client";

import { TASK_STATUSES } from "@thera/contracts/tasks";
import { useId, useState } from "react";
import { TASK_STATUS_LABELS } from "~/app/dashboard/_constants/tasks";
import { FOCUS_RING_INSET } from "~/app/dashboard/_constants/focus-ring";
import { EllipsisIcon } from "~/components/icons";
import { Popover } from "~/components/ui";
import { cn } from "~/utils/cn";
import { MENU_ITEM_CLASS } from "./constants";
import type { TaskMoveMenuProps } from "./types";

export default function TaskMoveMenu({
  taskId,
  title,
  status,
  index,
  count,
  onMove,
}: TaskMoveMenuProps) {
  const [open, setOpen] = useState(false);
  const columnsId = useId();
  const positionId = useId();
  const atTop = index === 0;
  const atBottom = index === count - 1;

  function move(nextStatus: typeof status, nextIndex: number) {
    setOpen(false);
    onMove(nextStatus, nextIndex);
  }

  const positions = [
    { label: "Move to top", disabled: atTop, index: 0 },
    { label: "Move up", disabled: atTop, index: index - 1 },
    { label: "Move down", disabled: atBottom, index: index + 1 },
    { label: "Move to bottom", disabled: atBottom, index: Infinity },
  ];

  // Dragging isn't the only way to move a card (WCAG 2.5.7): this does the same with clicks.
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      align="end"
      contentLabel={`Move ${title}`}
      contentClassName="w-60 p-2"
      trigger={
        <button
          type="button"
          data-task-menu={taskId}
          aria-label={`Move ${title}`}
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground",
            FOCUS_RING_INSET,
          )}
        >
          <EllipsisIcon className="size-4" />
        </button>
      }
    >
      <div className="flex flex-col gap-2">
        <div role="group" aria-labelledby={columnsId} className="flex flex-col">
          <p
            id={columnsId}
            className="px-2 py-1 text-xs font-medium text-muted-foreground"
          >
            Move to column
          </p>
          {TASK_STATUSES.filter((column) => column !== status).map((column) => (
            <button
              key={column}
              type="button"
              className={MENU_ITEM_CLASS}
              onClick={() => move(column, Infinity)}
            >
              {TASK_STATUS_LABELS[column]}
            </button>
          ))}
        </div>
        <div
          role="group"
          aria-labelledby={positionId}
          className="flex flex-col border-t border-border pt-1"
        >
          <p
            id={positionId}
            className="px-2 py-1 text-xs font-medium text-muted-foreground"
          >
            Position in {TASK_STATUS_LABELS[status]}
          </p>
          {positions.map((position) => (
            <button
              key={position.label}
              type="button"
              disabled={position.disabled}
              className={MENU_ITEM_CLASS}
              onClick={() => move(status, position.index)}
            >
              {position.label}
            </button>
          ))}
        </div>
      </div>
    </Popover>
  );
}
