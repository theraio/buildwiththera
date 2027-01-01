"use client";

import { useToast } from "~/hooks/use-toast";

/**
 * Copies text to the clipboard and says so in a toast, or says it couldn't.
 *
 * @returns A function taking the text and the success message to show.
 */
export function useCopyText(): (text: string, copied: string) => Promise<void> {
  const toast = useToast();

  return async function copyText(text: string, copied: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(copied);
    } catch {
      toast.error("Couldn't copy. Select it and copy it by hand.");
    }
  };
}
