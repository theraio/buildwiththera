import type { ReactNode } from "react";
import type { ControllerRenderProps } from "react-hook-form";

/** What a field control needs to be labelled, described and flagged invalid. */
export interface FormFieldControlProps {
  id: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
}

export interface FormFieldRenderProps {
  /** The react-hook-form binding: `name`, `value`, `onChange`, `onBlur`, `ref`. */
  field: ControllerRenderProps;
  /** Spread onto the control so the label, description and error reach assistive tech. */
  controlProps: FormFieldControlProps;
  /** Id of the label, for a control named with `aria-labelledby` instead of `htmlFor`. */
  labelId: string;
}

export interface FormFieldProps {
  /** The form value this field edits. */
  name: string;
  label: string;
  /** Help text shown under the control and read with it. */
  description?: string;
  /** The label names a group of controls (radios) rather than one input. */
  group?: boolean;
  className?: string;
  children: (props: FormFieldRenderProps) => ReactNode;
}
