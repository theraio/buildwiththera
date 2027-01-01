"use client";

import { Combobox } from "~/components/ui/combobox";
import FormField from "../form-field";
import type { FormComboboxProps } from "./types";

function FormCombobox({
  name,
  label,
  description,
  fieldClassName,
  ...comboboxProps
}: FormComboboxProps) {
  return (
    <FormField
      name={name}
      label={label}
      description={description}
      className={fieldClassName}
    >
      {({ field, labelId, controlProps }) => {
        function handleValueChange(value: string | null) {
          field.onChange(value ?? "");
        }

        return (
          <Combobox
            {...comboboxProps}
            value={field.value || null}
            onValueChange={handleValueChange}
            disabled={comboboxProps.disabled || field.disabled}
            id={controlProps.id}
            aria-labelledby={`${labelId} ${controlProps.id}`}
            aria-describedby={controlProps["aria-describedby"]}
            aria-invalid={controlProps["aria-invalid"]}
          />
        );
      }}
    </FormField>
  );
}

export default FormCombobox;
