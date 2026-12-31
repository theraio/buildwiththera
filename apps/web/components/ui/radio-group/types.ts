import type { ReactNode, Ref } from "react";

export interface RadioGroupItem {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps {
  items: RadioGroupItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  name?: string;
  orientation?: "horizontal" | "vertical";
  className?: string;
  itemClassName?: string;
  /** Id of the element naming the group, e.g. a `<legend>`. */
  "aria-labelledby"?: string;
  /** Marks the group as invalid. */
  "aria-invalid"?: boolean;
  /** Id of the element describing the group, e.g. help text. */
  "aria-describedby"?: string;
  /** The group's root element, so a form can reach it. */
  ref?: Ref<HTMLDivElement>;
  "data-testid"?: string;
}
