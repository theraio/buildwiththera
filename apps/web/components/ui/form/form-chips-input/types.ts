import type { ChipsInputProps } from "~/components/ui/chips-input";
import type { FormFieldProps } from "../form-field";

/** The input's own props pass through to `ChipsInput`; the chips are the form's value. */
export interface FormChipsInputProps
  extends
    Omit<
      ChipsInputProps,
      "id" | "name" | "value" | "onValueChange" | "aria-invalid"
    >,
    Pick<FormFieldProps, "name" | "label" | "description"> {
  /** Class for the field wrapper. */
  fieldClassName?: string;
}
