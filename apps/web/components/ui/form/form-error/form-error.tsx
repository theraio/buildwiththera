"use client";

import { useContext } from "react";
import { useFormContext } from "react-hook-form";
import { ConditionalContainer } from "~/components/ui/conditional-container";
import { cn } from "~/utils/cn";
import { FormContext } from "../context";
import type { FormErrorProps } from "./types";

function FormError({ className }: FormErrorProps) {
  const { getErrorMessage } = useContext(FormContext);
  const {
    formState: { errors },
  } = useFormContext();
  const message = errors.root?.message;

  return (
    <ConditionalContainer conditional={Boolean(message)}>
      <p role="alert" className={cn("text-sm text-foreground", className)}>
        {message ? getErrorMessage(message) : null}
      </p>
    </ConditionalContainer>
  );
}

export default FormError;
