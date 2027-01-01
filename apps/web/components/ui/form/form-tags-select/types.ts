import type { TagsSelectProps } from "~/components/ui/tags-select";
import type { FormFieldProps } from "../form-field";

/** The control's own props pass through to `TagsSelect`; value and change come from the form. */
export interface FormTagsSelectProps
  extends
    Omit<
      TagsSelectProps,
      | "id"
      | "value"
      | "onValueChange"
      | "aria-labelledby"
      | "aria-describedby"
      | "aria-invalid"
    >,
    Pick<FormFieldProps, "name" | "label" | "hideLabel" | "description"> {
  /** Class for the field wrapper; `className` styles the trigger itself. */
  fieldClassName?: string;
}
