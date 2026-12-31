import type { DatePickerProps } from "~/components/ui/date-picker";
import type { FormFieldProps } from "../form-field";

/**
 * The picker's own props pass through to `DatePicker`. The form holds the day as `YYYY-MM-DD`
 * (the shape contracts use for a calendar day), or `null` when there is none.
 */
export interface FormDatePickerProps
  extends
    Omit<
      DatePickerProps,
      | "id"
      | "value"
      | "defaultValue"
      | "onValueChange"
      | "aria-label"
      | "aria-describedby"
      | "aria-invalid"
    >,
    Pick<FormFieldProps, "name" | "label" | "description"> {
  /** Class for the field wrapper; `className` styles the picker's trigger. */
  fieldClassName?: string;
}
