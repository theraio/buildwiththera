import type { InputProps } from "~/components/ui/input";

/** The input's own props pass through to `Input`; the chips are `value`, kept by the caller. */
export interface ChipsInputProps extends Omit<
  InputProps,
  "value" | "defaultValue" | "onChange" | "ref" | "size" | "type"
> {
  value: string[];
  /** Called with the whole new list after a chip is added or removed. */
  onValueChange: (value: string[]) => void;
  /** The most chips there can be: adding past it is refused and says so. */
  max?: number;
  /** What one chip is, in the singular: names the list and each remove button ("label"). */
  itemName?: string;
}
