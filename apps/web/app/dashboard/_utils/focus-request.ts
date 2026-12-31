// A flag, not state: it has to survive the navigation that unmounts whoever set it.
let isFocusRequested = false;

/** Asks the next page to move focus to its heading, e.g. after a dialog's action navigates away. */
export function requestHeadingFocus(): void {
  isFocusRequested = true;
}

/**
 * Takes the pending focus request, if any.
 *
 * @returns `true` once per `requestHeadingFocus` call.
 */
export function consumeHeadingFocusRequest(): boolean {
  const requested = isFocusRequested;
  isFocusRequested = false;
  return requested;
}
