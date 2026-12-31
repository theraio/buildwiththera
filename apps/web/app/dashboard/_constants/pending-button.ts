/**
 * Look of a button that is busy but stays focusable (`aria-disabled` plus a click guard, since
 * `disabled` would drop the focus it holds). Pair it with the guard in the click or submit handler.
 */
export const PENDING_BUTTON =
  "aria-disabled:pointer-events-none aria-disabled:opacity-50";
