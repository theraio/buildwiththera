"use client";

import { RadioGroup } from "~/components/ui/radio-group";
import FormField from "../form-field";
import type { FormRadioGroupProps } from "./types";

function FormRadioGroup({
  name,
  label,
  description,
  fieldClassName,
  ...radioGroupProps
}: FormRadioGroupProps) {
  return (
    <FormField
      group
      name={name}
      label={label}
      description={description}
      className={fieldClassName}
    >
      {({ field, labelId, controlProps }) => (
        <RadioGroup
          {...radioGroupProps}
          name={field.name}
          value={field.value}
          disabled={radioGroupProps.disabled || field.disabled}
          onValueChange={field.onChange}
          aria-labelledby={labelId}
          aria-describedby={controlProps["aria-describedby"]}
          aria-invalid={controlProps["aria-invalid"]}
          ref={field.ref}
        />
      )}
    </FormField>
  );
}

export default FormRadioGroup;
