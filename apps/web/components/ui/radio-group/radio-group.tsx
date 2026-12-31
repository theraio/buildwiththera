"use client";

import { useId } from "react";
import { ConditionalContainer } from "~/components/ui/conditional-container";
import RadioGroupCore from "./radio-group-core";
import { RadioGroupProps } from "./types";
import { cn } from "~/utils/cn";

function RadioGroup({
  items,
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  name,
  orientation = "vertical",
  className,
  itemClassName,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ref,
  "data-testid": dataTestId,
}: RadioGroupProps) {
  const idPrefix = useId();

  return (
    <RadioGroupCore
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      disabled={disabled}
      name={name}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      aria-invalid={ariaInvalid}
      ref={ref}
      orientation={orientation}
      className={cn(
        "flex gap-3",
        orientation === "vertical" ? "flex-col" : "flex-row flex-wrap",
        className,
      )}
      data-testid={dataTestId}
    >
      {items.map((item) => {
        const itemId = `${idPrefix}-${item.value}`;
        const descriptionId = item.description
          ? `${itemId}-description`
          : undefined;
        const isItemDisabled = disabled || item.disabled;

        return (
          <div
            key={item.value}
            data-slot="radio-group-option"
            className={cn("flex items-start gap-2", itemClassName)}
          >
            <RadioGroupCore.Item
              id={itemId}
              value={item.value}
              disabled={isItemDisabled}
              aria-describedby={descriptionId}
              className="mt-0.5"
            />
            <div className="flex flex-col gap-0.5">
              <label
                htmlFor={itemId}
                className={cn(
                  "text-sm font-medium text-foreground",
                  isItemDisabled
                    ? "cursor-not-allowed opacity-50"
                    : "cursor-pointer",
                )}
              >
                {item.label}
              </label>
              <ConditionalContainer conditional={Boolean(item.description)}>
                <p
                  id={descriptionId}
                  className="text-xs font-normal text-foreground"
                >
                  {item.description}
                </p>
              </ConditionalContainer>
            </div>
          </div>
        );
      })}
    </RadioGroupCore>
  );
}

export default RadioGroup;
