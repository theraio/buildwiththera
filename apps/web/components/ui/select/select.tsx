"use client";

import { SelectOption, SelectOptionGroup, SelectProps } from "./types";

import { ConditionalContainer } from "~/components/ui/conditional-container";
import SelectCore from "./select-core";
import { cn } from "~/utils/cn";
import { selectTriggerVariants } from "./constants";
import { useState } from "react";

function isGroupedOptions(
  options: SelectOption[] | SelectOptionGroup[],
): options is SelectOptionGroup[] {
  return options.length > 0 && "options" in options[0];
}

function Select({
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder = "Select an option",
  disabled = false,
  name,
  open,
  onOpenChange,
  className,
  contentClassName,
  id,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  "aria-label": ariaLabel,
  "data-testid": dataTestId,
}: SelectProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isOpenControlled = open !== undefined;
  const internalOpen = isOpenControlled ? open : uncontrolledOpen;

  function handleOpenChange(next: boolean) {
    if (!isOpenControlled) setUncontrolledOpen(next);
    onOpenChange?.(next);
  }

  const [uncontrolledValue, setUncontrolledValue] = useState(
    defaultValue ?? "",
  );
  const isValueControlled = value !== undefined;
  const internalValue = isValueControlled ? value : uncontrolledValue;

  function handleValueChange(next: string) {
    if (!isValueControlled) setUncontrolledValue(next);
    onValueChange?.(next);
  }

  const groups: SelectOptionGroup[] = isGroupedOptions(options)
    ? options
    : [{ label: "", options }];

  return (
    <SelectCore
      value={internalValue}
      onValueChange={handleValueChange}
      disabled={disabled}
      name={name}
      open={internalOpen}
      onOpenChange={handleOpenChange}
    >
      <SelectCore.Trigger
        className={cn(selectTriggerVariants({ disabled }), className)}
        id={id}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        aria-label={ariaLabel}
        data-testid={dataTestId}
      >
        <SelectCore.Value placeholder={placeholder} />
        <SelectCore.Icon />
      </SelectCore.Trigger>
      <SelectCore.Content className={contentClassName}>
        {groups.map((group, index) => (
          <div key={group.label || "default"}>
            <ConditionalContainer
              conditional={index > 0 && Boolean(group.label)}
            >
              <SelectCore.Separator />
            </ConditionalContainer>
            <SelectCore.Group>
              <ConditionalContainer conditional={Boolean(group.label)}>
                <SelectCore.Label>{group.label}</SelectCore.Label>
              </ConditionalContainer>
              {group.options.map((option) => (
                <SelectCore.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                >
                  {option.label}
                </SelectCore.Item>
              ))}
            </SelectCore.Group>
          </div>
        ))}
      </SelectCore.Content>
    </SelectCore>
  );
}

export default Select;
