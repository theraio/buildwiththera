"use client";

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
      {({ field, controlProps }) => (
        <Input
          {...inputProps}
          {...field}
          {...controlProps}
          onBlur={(event) => {
            field.onBlur();
            onBlur?.(event);
          }}
        />
      )}
    </FormField>
  );
}

export default FormInput;
