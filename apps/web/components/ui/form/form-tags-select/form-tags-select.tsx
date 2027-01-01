"use client";

import { TagsSelect } from "~/components/ui/tags-select";
import FormField from "../form-field";
import type { FormTagsSelectProps } from "./types";

function FormTagsSelect({
  name,
  label,
  hideLabel,
  description,
  fieldClassName,
  ...tagsSelectProps
}: FormTagsSelectProps) {
  return (
    <FormField
      name={name}
      label={label}
      hideLabel={hideLabel}
      description={description}
      className={fieldClassName}
    >
      {({ field, labelId, controlProps }) => (
        <TagsSelect
          {...tagsSelectProps}
          id={controlProps.id}
          value={field.value ?? []}
          disabled={tagsSelectProps.disabled || field.disabled}
          onValueChange={field.onChange}
          aria-labelledby={labelId}
          aria-describedby={controlProps["aria-describedby"]}
          aria-invalid={controlProps["aria-invalid"]}
        />
      )}
    </FormField>
  );
}

export default FormTagsSelect;
