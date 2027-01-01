"use client";

import { MAX_NOTES_LENGTH } from "@thera/contracts/leads";
import { useId, useState, type ChangeEvent } from "react";
import SaveStatus from "~/app/dashboard/_components/save-status";
import { useAutosave } from "~/app/dashboard/_hooks/use-autosave";
import { Textarea } from "~/components/ui";
import { trpc, useInvalidate } from "~/widgets/trpc/client";
import type { LeadNotesPatch, LeadNotesProps } from "./types";

export default function LeadNotes({ lead }: LeadNotesProps) {
  const id = useId();
  const invalidate = useInvalidate();
  // Only the first value comes from the server: later refetches must not overwrite what's being typed.
  const [notes, setNotes] = useState(lead.notes);
  const updateLead = trpc.lead.update.useMutation();

  const { status, schedule, flush } = useAutosave<LeadNotesPatch>({
    save: async (patch) => {
      await updateLead.mutateAsync({ id: lead.id, ...patch });
      await invalidate(trpc.lead.get);
    },
  });

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setNotes(event.target.value);
    schedule({ notes: event.target.value });
  }

  function handleRetry() {
    void flush();
  }

  // `ph-no-capture`: PostHog never records or autocaptures the notes.
  return (
    <section className="ph-no-capture flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold text-foreground">
          Notes
        </label>
        <SaveStatus status={status} onRetry={handleRetry} />
      </div>
      <Textarea
        id={id}
        value={notes}
        maxLength={MAX_NOTES_LENGTH}
        onChange={handleChange}
        className="max-w-prose"
      />
    </section>
  );
}
