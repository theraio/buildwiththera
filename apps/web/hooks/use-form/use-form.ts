"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm as useReactHookForm } from "react-hook-form";
import type { FormSchema, UseFormOptions, UseFormResult } from "./types";

/**
 * The only hook allowed to create a react-hook-form instance, so swapping the form library or
 * its validation adapter means editing this file and `components/ui/form` only.
 *
 * @param options - The zod schema that validates the form and the values it starts with.
 * @returns The form instance to hand to `<Form form={...}>`.
 */
function useForm<TSchema extends FormSchema>({
  schema,
  defaultValues,
}: UseFormOptions<TSchema>): UseFormResult<TSchema> {
  // `Form` moves focus once React has rendered the error: react-hook-form would do it before,
  // leaving a screen reader on a field that doesn't yet say it is invalid.
  return useReactHookForm({
    resolver: zodResolver(schema),
    defaultValues,
    shouldFocusError: false,
  });
}

export default useForm;
