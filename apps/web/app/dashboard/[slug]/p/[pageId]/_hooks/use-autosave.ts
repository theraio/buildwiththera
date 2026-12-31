"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AUTOSAVE_DELAY_MS } from "../_constants/autosave";
import type { SaveStatus } from "../_types/save-status";

interface UseAutosaveOptions<Patch extends object> {
  /** Sends a patch; rejecting marks the save as failed and keeps the patch for a retry. */
  save: (patch: Patch) => Promise<unknown>;
  delayMs?: number;
}

/**
 * Debounced autosave. Edits are merged into one pending patch and sent once the user pauses;
 * only one request runs at a time, so an older save can't land after a newer one. Whatever is
 * pending is flushed when the component unmounts or the tab is hidden, and closing the tab with
 * unsaved changes asks for confirmation.
 *
 * @param options - The save function and the debounce delay.
 * @returns The status to show, `schedule` for each edit, and `flush` to save now (also the retry
 *   after a failure).
 */
export function useAutosave<Patch extends object>({
  save,
  delayMs = AUTOSAVE_DELAY_MS,
}: UseAutosaveOptions<Patch>) {
  const [status, setStatus] = useState<SaveStatus>("saved");
  const saveRef = useRef(save);
  const pending = useRef<Patch | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const inFlight = useRef<Promise<void> | null>(null);

  useEffect(() => {
    saveRef.current = save;
  });

  const run = useCallback((): Promise<void> => {
    if (inFlight.current) return inFlight.current;

    inFlight.current = (async () => {
      // Edits made while a request runs are sent right after it, in this same loop.
      while (pending.current) {
        const patch = pending.current;
        pending.current = null;
        try {
          await saveRef.current(patch);
        } catch {
          // Put it back (newer edits win), so a retry or the next edit sends it again.
          pending.current = { ...patch, ...(pending.current ?? {}) };
          setStatus("error");
          return;
        }
      }
      setStatus("saved");
    })().finally(() => {
      inFlight.current = null;
    });
    return inFlight.current;
  }, []);

  const flush = useCallback((): Promise<void> => {
    clearTimeout(timer.current);
    if (!pending.current) return inFlight.current ?? Promise.resolve();
    setStatus("saving");
    return run();
  }, [run]);

  const schedule = useCallback(
    (patch: Patch) => {
      pending.current = { ...(pending.current ?? {}), ...patch };
      setStatus("saving");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void run(), delayMs);
    },
    [run, delayMs],
  );

  useEffect(() => {
    // A save that can't finish before the page goes away is the one thing worth a prompt.
    function warnIfUnsaved(event: BeforeUnloadEvent) {
      if (!pending.current && !inFlight.current) return;
      event.preventDefault();
      event.returnValue = "";
    }
    function flushWhenHidden() {
      if (document.visibilityState === "hidden") void flush();
    }

    window.addEventListener("beforeunload", warnIfUnsaved);
    document.addEventListener("visibilitychange", flushWhenHidden);
    return () => {
      window.removeEventListener("beforeunload", warnIfUnsaved);
      document.removeEventListener("visibilitychange", flushWhenHidden);
      // Leaving the page (or the editor unmounting) must not drop the last edits.
      void flush();
    };
  }, [flush]);

  return { status, schedule, flush };
}
