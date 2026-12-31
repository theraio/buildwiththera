/**
 * Holds a handler's answer back until at least `minMs` have passed since it started, so fast and
 * slow branches can't be told apart by timing. A rejection is held back the same way.
 *
 * @param minMs - The shortest time the call may take.
 * @param work - The handler.
 * @param onSlow - Called, with how long the call took, when it took longer than `minMs` on its own:
 *   past the floor, timing can tell requests apart again, so someone should know.
 * @returns Whatever `work` returns, no sooner than `minMs` after the call.
 */
export async function withMinimumDuration<T>(
  minMs: number,
  work: () => Promise<T>,
  onSlow?: (elapsedMs: number) => void,
): Promise<T> {
  const startedAt = Date.now();
  const settled = await work().then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  );
  const elapsed = Date.now() - startedAt;
  if (elapsed > minMs) onSlow?.(elapsed);
  else await new Promise((resolve) => setTimeout(resolve, minMs - elapsed));

  if (!settled.ok) throw settled.error;
  return settled.value;
}
