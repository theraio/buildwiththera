"use client";

import { ChipsInput } from "~/components/ui/chips-input";
import FormField from "../form-field";
import type { FormChipsInputProps } from "./types";

function FormChipsInput({
  name,
  label,
  description,
  fieldClassName,
  onBlur,
  ...chipsInputProps
}: FormChipsInputProps) {
  return (
    <FormField
      name={name}
      label={label}
      description={description}
      className={fieldClassName}
    >
      {({ field, controlProps }) => (
        <ChipsInput
          {...chipsInputProps}
          {...controlProps}
          name={field.name}
          value={field.value}
          disabled={chipsInputProps.disabled || field.disabled}
          onValueChange={field.onChange}
          onBlur={(event) => {
            field.onBlur();
            onBlur?.(event);
          }}
        />
      )}
    </FormField>
  );
}

export default FormChipsInput;
