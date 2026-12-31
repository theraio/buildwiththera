import type { ReactNode } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";

export interface FormContextValue {
  /** Turns an error's message (e.g. a contract key) into the text shown under the field. */
  getErrorMessage: (message: string) => string;
}

export interface FormProps<
  TInput extends FieldValues,
  TOutput extends FieldValues,
> extends Partial<FormContextValue> {
  /** The instance `useForm` returned. Fields inside bind to it by `name`. */
  form: UseFormReturn<TInput, unknown, TOutput>;
  /** Called with the schema's output once every field is valid. */
  onSubmit: (values: TOutput) => unknown;
  className?: string;
  children: ReactNode;
}
