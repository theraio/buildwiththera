import type { InputProps } from "~/components/ui/input";
import type { FormFieldProps } from "../form-field";

/** The control's own props pass through to `Input`; value, change and blur come from the form. */
export interface FormInputProps
  extends
    Omit<InputProps, "id" | "name" | "value" | "defaultValue" | "onChange">,
    Pick<FormFieldProps, "name" | "label" | "hideLabel" | "description"> {
  /** Class for the field wrapper; `className` styles the input itself. */
  fieldClassName?: string;
}
