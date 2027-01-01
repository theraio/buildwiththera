import type { ComboboxProps } from "~/components/ui/combobox";
import type { FormFieldProps } from "../form-field";

/** The `Combobox` props a form passes through: a single pick, held by the form. */
export type FormComboboxSelectProps = Extract<
  ComboboxProps,
  { multiple?: false }
>;

/**
 * The combobox's own props pass through to `Combobox`. The form holds the picked value, or an
 * empty string when there is none.
 */
export interface FormComboboxProps
  extends
    Omit<
      FormComboboxSelectProps,
      | "multiple"
      | "id"
      | "value"
      | "onValueChange"
      | "aria-labelledby"
      | "aria-describedby"
      | "aria-invalid"
    >,
    Pick<FormFieldProps, "name" | "label" | "description"> {
  /** Class for the field wrapper; `className` styles the combobox's trigger. */
  fieldClassName?: string;
}
