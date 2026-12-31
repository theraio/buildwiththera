import type {
  DefaultValues,
  FieldValues,
  UseFormReturn,
} from "react-hook-form";
import type { z, ZodType } from "zod";

export type { FieldValues, UseFormReturn };

/** A zod schema whose input and output are both plain objects. */
export type FormSchema = ZodType<FieldValues, FieldValues>;

export interface UseFormOptions<TSchema extends FormSchema> {
  /** Validates the values on submit; its output is what `onSubmit` receives. */
  schema: TSchema;
  defaultValues: DefaultValues<z.input<TSchema>>;
}

export type UseFormResult<TSchema extends FormSchema> = UseFormReturn<
  z.input<TSchema>,
  unknown,
  z.output<TSchema>
>;
