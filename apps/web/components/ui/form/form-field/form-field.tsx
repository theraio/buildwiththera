"use client";

import { useContext, useId } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { ConditionalContainer } from "~/components/ui/conditional-container";
import { cn } from "~/utils/cn";
import { FormContext } from "../context";
import { getFieldErrorMessage } from "../utils";
import type { FormFieldProps } from "./types";

function FormField({
  name,
  label,
  hideLabel = false,
  description,
  group = false,
  className,
  children,
}: FormFieldProps) {
  const { control } = useFormContext();
  const { getErrorMessage } = useContext(FormContext);
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const labelClassName = cn("text-sm font-medium text-foreground", {
    "sr-only": hideLabel,
  });

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const message = getFieldErrorMessage(fieldState.error);
        const error = message ? getErrorMessage(message) : undefined;
        const describedBy = [
          description ? descriptionId : undefined,
          error ? errorId : undefined,
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <div className={cn("flex flex-col gap-1.5", className)}>
            <ConditionalContainer conditional={!group}>
              <label id={labelId} htmlFor={id} className={labelClassName}>
                {label}
              </label>
            </ConditionalContainer>
            <ConditionalContainer conditional={group}>
              <span id={labelId} className={labelClassName}>
                {label}
              </span>
            </ConditionalContainer>
            {children({
              field,
              labelId,
              controlProps: {
                id,
                "aria-invalid": error ? true : undefined,
                "aria-describedby": describedBy || undefined,
              },
            })}
            <ConditionalContainer conditional={Boolean(description)}>
              <p id={descriptionId} className="text-xs text-muted-foreground">
                {description}
              </p>
            </ConditionalContainer>
            <ConditionalContainer conditional={Boolean(error)}>
              {/* Magenta text on white misses AA (see DESIGN.md): the invalid border and dot carry the colour. */}
              <p
                id={errorId}
                role="alert"
                className="flex items-center gap-1.5 text-xs text-foreground"
              >
                <span
                  aria-hidden
                  className="size-1.5 shrink-0 rounded-full bg-destructive"
                />
                {error}
              </p>
            </ConditionalContainer>
          </div>
        );
      }}
    />
  );
}

export default FormField;
