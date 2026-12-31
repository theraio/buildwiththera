"use client";

import { useId } from "react";
import { DatePicker } from "~/components/ui/date-picker";
import { DATE_FORMATS, formatDate, parseDateOnly } from "~/utils/date";
import FormField from "../form-field";
import type { FormDatePickerProps } from "./types";

function FormDatePicker({
  name,
  label,
  description,
  fieldClassName,
  placeholder = "No date",
  ...datePickerProps
}: FormDatePickerProps) {
  const valueId = useId();

  return (
    <FormField
      name={name}
      label={label}
      description={description}
      className={fieldClassName}
    >
      {({ field, controlProps }) => {
        const date = field.value ? parseDateOnly(field.value) : null;

        return (
          <>
            <DatePicker
              {...datePickerProps}
              placeholder={placeholder}
              value={date}
              onValueChange={(next) =>
                field.onChange(next ? formatDate(next, DATE_FORMATS.ISO) : null)
              }
              disabled={datePickerProps.disabled || field.disabled}
              id={controlProps.id}
              aria-invalid={controlProps["aria-invalid"]}
              // The label names the trigger, not its text: the day is described separately.
              aria-describedby={[controlProps["aria-describedby"], valueId]
                .filter(Boolean)
                .join(" ")}
            />
            <span id={valueId} className="sr-only">
              {date ? formatDate(date, DATE_FORMATS.LONG) : placeholder}
            </span>
          </>
        );
      }}
    </FormField>
  );
}

export default FormDatePicker;
