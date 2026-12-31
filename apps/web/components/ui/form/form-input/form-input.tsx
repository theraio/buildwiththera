"use client";

import { Input } from "~/components/ui/input";
import FormField from "../form-field";
import type { FormInputProps } from "./types";

function FormInput({
  name,
  label,
  description,
  fieldClassName,
  ...inputProps
}: FormInputProps) {
  return (
    <FormField
      name={name}
      label={label}
      description={description}
      className={fieldClassName}
    >
      {({ field, controlProps }) => (
        <Input {...inputProps} {...field} {...controlProps} />
      )}
    </FormField>
  );
}

export default FormInput;
