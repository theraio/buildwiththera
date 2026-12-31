import { Input } from "~/components/ui";
import type { FormFieldProps } from "./types";

export default function FormField({
  id,
  label,
  error,
  ...inputProps
}: FormFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...inputProps}
      />
      {error && (
        // Magenta text on white misses AA (see DESIGN.md): the invalid border and dot carry the colour.
        <p
          id={errorId}
          className="flex items-center gap-1.5 text-xs text-foreground"
        >
          <span
            aria-hidden
            className="size-1.5 shrink-0 rounded-full bg-destructive"
          />
          {error}
        </p>
      )}
    </div>
  );
}
