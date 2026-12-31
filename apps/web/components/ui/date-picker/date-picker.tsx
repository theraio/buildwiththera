"use client";

import { CalendarIcon, XIcon } from "~/components/icons";
import { DEFAULT_DATE_FORMAT, formatDate } from "~/utils/date";
import { useId, useRef, useState } from "react";

import { Calendar } from "~/components/ui/calendar";
import { ConditionalContainer } from "~/components/ui/conditional-container";
import { DatePickerProps } from "./types";
import { PopoverCore } from "~/components/ui/popover";
import { cn } from "~/utils/cn";
import { datePickerTriggerVariants } from "./constants";

function DatePicker({
  value,
  defaultValue,
  onValueChange,
  placeholder = "Pick a date",
  disabled = false,
  open,
  onOpenChange,
  dateFormat = DEFAULT_DATE_FORMAT,
  defaultMonth,
  captionLayout = "label",
  className,
  contentClassName,
  side,
  align,
  id,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  "data-testid": dataTestId,
}: DatePickerProps) {
  const contentId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [uncontrolledValue, setUncontrolledValue] = useState<Date | undefined>(
    defaultValue,
  );
  // Decided once at mount: whether `value` is undefined on a later render
  // (e.g. after clearing) must not flip the component back to uncontrolled,
  // or it would fall back to stale internal state instead of staying blank.
  const [isValueControlled] = useState(() => value !== undefined);
  const selectedDate =
    (isValueControlled ? value : uncontrolledValue) ?? undefined;

  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [isOpenControlled] = useState(() => open !== undefined);
  const internalOpen = isOpenControlled ? open : uncontrolledOpen;

  function handleOpenChange(next: boolean) {
    if (!isOpenControlled) setUncontrolledOpen(next);
    onOpenChange?.(next);
  }

  function handleSelect(date: Date | undefined) {
    if (!isValueControlled) setUncontrolledValue(date);
    onValueChange?.(date);
    handleOpenChange(false);
  }

  // The clear button sits beside the trigger, not over it, so each has its own target; 24px is WCAG 2.5.8's minimum.
  const showClear = !disabled && selectedDate !== undefined;

  return (
    <PopoverCore open={internalOpen} onOpenChange={handleOpenChange}>
      <div className="inline-flex items-center gap-1">
        <PopoverCore.Trigger asChild>
          <button
            ref={triggerRef}
            id={id}
            type="button"
            role="combobox"
            aria-expanded={internalOpen}
            aria-controls={contentId}
            disabled={disabled}
            data-empty={!selectedDate}
            data-slot="date-picker-trigger"
            aria-label={ariaLabel}
            aria-describedby={ariaDescribedBy}
            aria-invalid={ariaInvalid}
            data-testid={dataTestId}
            className={cn(datePickerTriggerVariants({ disabled }), className)}
          >
            <CalendarIcon className="size-4 shrink-0" />
            <ConditionalContainer conditional={Boolean(selectedDate)}>
              {formatDate(selectedDate, dateFormat)}
            </ConditionalContainer>
            <ConditionalContainer conditional={!selectedDate}>
              <span>{placeholder}</span>
            </ConditionalContainer>
          </button>
        </PopoverCore.Trigger>
        <ConditionalContainer conditional={showClear}>
          <button
            type="button"
            aria-label="Clear date"
            onClick={() => {
              handleSelect(undefined);
              // The button is gone once the date is cleared: keep focus in the control.
              triggerRef.current?.focus();
            }}
            className="grid size-6 shrink-0 place-items-center rounded-sm text-foreground outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <XIcon className="size-4" />
          </button>
        </ConditionalContainer>
      </div>
      <PopoverCore.Content
        id={contentId}
        side={side}
        align={align}
        className={cn("w-auto p-0", contentClassName)}
      >
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={handleSelect}
          defaultMonth={defaultMonth ?? selectedDate}
          captionLayout={captionLayout}
        />
      </PopoverCore.Content>
    </PopoverCore>
  );
}

export default DatePicker;
