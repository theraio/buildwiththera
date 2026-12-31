import type { ReactNode } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";

export interface FormContextValue {
  /** Turns an error's message (e.g. a contract key) into the text shown under the field. */
  getErrorMessage: (message: string) => string;
  /**
   * Fields announce their error as it appears, because the form validates while the user types
   * (`onValidChange`). Off for submit-validated forms, whose focus move already reads the error.
   */
  liveErrors: boolean;
}

export interface FormProps<
  TInput extends FieldValues,
  TOutput extends FieldValues,
> extends Partial<Pick<FormContextValue, "getErrorMessage">> {
  /** The instance `useForm` returned. Fields inside bind to it by `name`. */
  form: UseFormReturn<TInput, unknown, TOutput>;
  /** Called with the schema's output once every field is valid. */
  onSubmit: (values: TOutput) => unknown;
  /**
   * Called with the schema's output after each edit the user makes that leaves every field
   * valid, for a form that saves as you type. Each edit is validated as it happens, so errors
   * show live; resetting or setting a value from code doesn't call it.
   */
  onValidChange?: (values: TOutput) => unknown;
  className?: string;
  children: ReactNode;
}
