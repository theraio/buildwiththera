import type { SelectProps } from "~/components/ui/select";
import type { FormFieldProps } from "../form-field";

/** The control's own props pass through to `Select`; value and change come from the form. */
export interface FormSelectProps
  extends
    Omit<
      SelectProps,
      | "id"
      | "name"
      | "value"
      | "defaultValue"
      | "onValueChange"
      | "aria-label"
      | "aria-labelledby"
      | "aria-describedby"
      | "aria-invalid"
    >,
    Pick<FormFieldProps, "name" | "label" | "hideLabel" | "description"> {
  /** Class for the field wrapper; `className` styles the trigger itself. */
  fieldClassName?: string;
}
