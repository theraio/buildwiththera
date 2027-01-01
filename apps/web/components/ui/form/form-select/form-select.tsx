"use client";

import { Select } from "~/components/ui/select";
import FormField from "../form-field";
import type { FormSelectProps } from "./types";

function FormSelect({
  name,
  label,
  hideLabel,
  description,
  fieldClassName,
  ...selectProps
}: FormSelectProps) {
  return (
    <FormField
      name={name}
      label={label}
      hideLabel={hideLabel}
      description={description}
      className={fieldClassName}
    >
      {({ field, labelId, controlProps }) => (
        <Select
          {...selectProps}
          id={controlProps.id}
          name={field.name}
          value={field.value ?? ""}
          disabled={selectProps.disabled || field.disabled}
          onValueChange={field.onChange}
          aria-labelledby={labelId}
          aria-describedby={controlProps["aria-describedby"]}
          aria-invalid={controlProps["aria-invalid"]}
        />
      )}
    </FormField>
  );
}

export default FormSelect;
