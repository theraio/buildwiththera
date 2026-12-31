import type { RadioGroupProps } from "~/components/ui/radio-group";
import type { FormFieldProps } from "../form-field";

/** The group's own props pass through to `RadioGroup`; the selected value comes from the form. */
export interface FormRadioGroupProps
  extends
    Omit<
      RadioGroupProps,
      | "name"
      | "value"
      | "defaultValue"
      | "onValueChange"
      | "aria-labelledby"
      | "aria-describedby"
      | "aria-invalid"
      | "ref"
    >,
    Pick<FormFieldProps, "name" | "label" | "description"> {
  /** Class for the field wrapper; `className` styles the group itself. */
  fieldClassName?: string;
}
