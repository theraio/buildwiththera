"use client";

import type { FocusEvent } from "react";
import { Input } from "~/components/ui/input";
import FormField from "../form-field";
import type { FormInputProps } from "./types";

function FormInput({
  name,
  label,
  hideLabel,
  description,
  fieldClassName,
  onBlur,
  "aria-describedby": describedBy,
  ...inputProps
}: FormInputProps) {
  return (
    <FormField
      name={name}
      label={label}
      hideLabel={hideLabel}
      description={description}
      className={fieldClassName}
    >
      {({ field, controlProps }) => {
        function handleBlur(event: FocusEvent<HTMLInputElement>) {
          field.onBlur();
          onBlur?.(event);
        }

        return (
          <Input
            {...inputProps}
            {...field}
            {...controlProps}
            aria-describedby={
              [describedBy, controlProps["aria-describedby"]]
                .filter(Boolean)
                .join(" ") || undefined
            }
            onBlur={handleBlur}
          />
        );
      }}
    </FormField>
  );
}

export default FormInput;
