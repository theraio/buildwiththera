"use client";

import { useEffect, useRef } from "react";
import { FormProvider, type FieldValues } from "react-hook-form";
import { createNamespaceComponent } from "~/utils/create-namespace-component";
import { DEFAULT_GET_ERROR_MESSAGE } from "./constants";
import { FormContext } from "./context";
import FormError from "./form-error";
import FormField from "./form-field";
import FormInput from "./form-input";
import FormRadioGroup from "./form-radio-group";
import type { FormProps } from "./types";
import { getFocusTarget } from "./utils";

function Form<TInput extends FieldValues, TOutput extends FieldValues>({
  form,
  onSubmit,
  getErrorMessage = DEFAULT_GET_ERROR_MESSAGE,
  className,
  children,
}: FormProps<TInput, TOutput>) {
  const formRef = useRef<HTMLFormElement>(null);
  const flaggedFields = useRef(new Set<HTMLElement>());
  const handledSubmitCount = useRef(0);
  const { errors, submitCount } = form.formState;

  // Moves focus to an invalid field after a failed submit or a `setError` (e.g. the server
  // refused a value). It runs once React has rendered `aria-invalid` and the error text, so a
  // screen reader reads the error with the field. Typing never moves focus: a field that turns
  // invalid under the cursor is left alone.
  useEffect(() => {
    const fields = Array.from(
      formRef.current?.querySelectorAll<HTMLElement>('[aria-invalid="true"]') ??
        [],
    );
    const added = fields.filter((field) => !flaggedFields.current.has(field));
    const isNewSubmit = submitCount !== handledSubmitCount.current;
    const isTyping = added.some((field) =>
      field.contains(document.activeElement),
    );

    flaggedFields.current = new Set(fields);
    handledSubmitCount.current = submitCount;

    const target = isNewSubmit ? fields[0] : added[0];
    if (target && (isNewSubmit || !isTyping)) getFocusTarget(target).focus();
  }, [errors, submitCount]);

  return (
    <FormProvider {...form}>
      <FormContext.Provider value={{ getErrorMessage }}>
        <form
          ref={formRef}
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          className={className}
        >
          {children}
        </form>
      </FormContext.Provider>
    </FormProvider>
  );
}

export default createNamespaceComponent(Form, {
  Field: FormField,
  Input: FormInput,
  RadioGroup: FormRadioGroup,
  Error: FormError,
});
