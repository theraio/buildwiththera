"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { XIcon } from "~/components/icons";
import { ConditionalContainer } from "~/components/ui/conditional-container";
import { Input } from "~/components/ui/input";
import { CHIP_CLASS, CHIP_REMOVE_CLASS } from "./constants";
import type { ChipsInputProps } from "./types";
import { splitChips } from "./utils";

function ChipsInput({
  value,
  onValueChange,
  max,
  maxLength,
  itemName = "item",
  onBlur,
  ...inputProps
}: ChipsInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  // The chips appearing and vanishing aren't announced on their own.
  const [announcement, setAnnouncement] = useState("");
  // Why the last add was refused: also shown, since the status region is only heard.
  const [refusal, setRefusal] = useState("");

  /** Adds the chips that fit; returns `false` when one was refused. */
  function add(added: string[]): boolean {
    const fresh = [...new Set(added)].filter((chip) => !value.includes(chip));
    if (fresh.length === 0) return true;

    const reason = getRefusal(fresh);
    setRefusal(reason ?? "");
    setAnnouncement(reason ?? `Added ${fresh.join(", ")}`);
    if (reason) return false;

    onValueChange([...value, ...fresh]);
    return true;
  }

  function getRefusal(fresh: string[]): string | undefined {
    if (max !== undefined && value.length + fresh.length > max)
      return `Up to ${max} ${itemName}${max === 1 ? "" : "s"}`;
    if (
      maxLength !== undefined &&
      fresh.some((chip) => chip.length > maxLength)
    )
      return `A ${itemName} can have up to ${maxLength} characters`;
    return undefined;
  }

  // A refused chip stays in the field to be edited.
  function commitDraft() {
    const chip = draft.trim();
    if (!chip || add([chip])) setDraft("");
  }

  function handleChange(text: string) {
    const { done, rest } = splitChips(text);
    setDraft(add(done) ? rest : done.join(", ") + rest);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    // Enter adds the chip; it mustn't also submit the form around the field.
    event.preventDefault();
    commitDraft();
  }

  function remove(chip: string) {
    setAnnouncement(`Removed ${chip}`);
    setRefusal("");
    onValueChange(value.filter((existing) => existing !== chip));
    // The button that was pressed is gone: keep focus in the control.
    inputRef.current?.focus();
  }

  return (
    <div className="flex flex-col gap-2">
      <ConditionalContainer conditional={value.length > 0}>
        <ul
          aria-label={`Current ${itemName}s`}
          className="flex flex-wrap gap-1.5"
        >
          {value.map((chip) => (
            <li key={chip} className={CHIP_CLASS}>
              <span className="max-w-40 truncate" title={chip}>
                {chip}
              </span>
              <button
                type="button"
                aria-label={`Remove ${itemName} ${chip}`}
                onClick={() => remove(chip)}
                className={CHIP_REMOVE_CLASS}
              >
                <XIcon className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      </ConditionalContainer>
      <Input
        autoComplete="off"
        {...inputProps}
        maxLength={maxLength}
        ref={inputRef}
        value={draft}
        onChange={(event) => handleChange(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={(event) => {
          commitDraft();
          onBlur?.(event);
        }}
      />
      <ConditionalContainer conditional={Boolean(refusal)}>
        <p aria-hidden className="text-xs text-foreground">
          {refusal}
        </p>
      </ConditionalContainer>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

export default ChipsInput;
