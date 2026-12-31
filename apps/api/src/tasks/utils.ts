import type { TaskStatus } from "@thera/contracts/tasks";
import { and, asc, eq, ne } from "drizzle-orm";
import { task } from "../db/schemas/task.ts";
import { MAX_POSITION, POSITION_GAP } from "./constants.ts";
import type { Transaction } from "./types.ts";

/**
 * Picks the position for a card dropped into a slot of a column.
 *
 * @param positions - The positions of the column's other cards, ascending.
 * @param index - The slot to drop into (0 = top). Clamped to the column's length.
 * @returns A position between the slot's neighbours, or `null` when no integer fits there (or it
 * would leave the safe range) and the column has to be renumbered.
 */
export function getPositionAt(
  positions: number[],
  index: number,
): number | null {
  const slot = Math.min(Math.max(index, 0), positions.length);
  const before = positions[slot - 1];
  const after = positions[slot];

  let position: number;
  if (before === undefined && after === undefined) position = POSITION_GAP;
  else if (before === undefined) position = after - POSITION_GAP;
  else if (after === undefined) position = before + POSITION_GAP;
  else if (after - before > 1)
    position = before + Math.floor((after - before) / 2);
  else return null;

  return Math.abs(position) <= MAX_POSITION ? position : null;
}

/**
 * Gives every card of a column its evenly spaced position, leaving one slot free for a card
 * that's about to land there.
 *
 * @param count - How many cards the column has (not counting the one landing).
 * @param index - The slot left free. Clamped to `count`.
 * @returns The positions of the `count` cards in order, and the free slot's position.
 */
export function spreadPositions(
  count: number,
  index: number,
): { positions: number[]; slot: number } {
  const slot = Math.min(Math.max(index, 0), count);
  const positions = Array.from(
    { length: count },
    (_, i) => (i < slot ? i + 1 : i + 2) * POSITION_GAP,
  );
  return { positions, slot: (slot + 1) * POSITION_GAP };
}

/**
 * Finds the position for a card entering a column. When no gap is left there, renumbers the
 * column's other cards with room for it, so the caller only has to write the one card.
 * Call it holding the client's row lock, or two cards can take the same slot.
 *
 * @param tx - The transaction holding the lock.
 * @param clientId - The board's client.
 * @param status - The column.
 * @param movingId - The card being moved, left out of the column, or `null` for a new card.
 * @param index - The slot to land in (0 = top); anything past the end means the bottom.
 * @returns The position to give the card.
 */
export async function getSlotPosition(
  tx: Transaction,
  clientId: string,
  status: TaskStatus,
  movingId: string | null,
  index: number,
): Promise<number> {
  const others = await tx
    .select({ id: task.id, position: task.position })
    .from(task)
    .where(
      and(
        eq(task.clientId, clientId),
        eq(task.status, status),
        movingId ? ne(task.id, movingId) : undefined,
      ),
    )
    .orderBy(asc(task.position), asc(task.id));

  const position = getPositionAt(
    others.map((row) => row.position),
    index,
  );
  if (position !== null) return position;

  const spread = spreadPositions(others.length, index);
  for (const [at, row] of others.entries()) {
    if (row.position === spread.positions[at]) continue;
    await tx
      .update(task)
      .set({ position: spread.positions[at] })
      .where(eq(task.id, row.id));
  }
  return spread.slot;
}
