import type { InputProps } from "~/components/ui";

export interface FormFieldProps extends Omit<InputProps, "id"> {
  id: string;
  label: string;
  /** Text shown under the input; also marks it invalid and links it via `aria-describedby`. */
  error?: string;
}
