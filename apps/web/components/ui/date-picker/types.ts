import type { CalendarProps } from "~/components/ui/calendar";
import type { PopoverProps } from "~/components/ui/popover";

export interface DatePickerProps {
  value?: Date;
  defaultValue?: Date;
  onValueChange?: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  dateFormat?: string;
  defaultMonth?: Date;
  captionLayout?: CalendarProps["captionLayout"];
  className?: string;
  contentClassName?: string;
  side?: PopoverProps["side"];
  align?: PopoverProps["align"];
  /** Names the trigger. It replaces the trigger's text as its name, so give the date another way (see `aria-describedby`). */
  "aria-label"?: string;
  /** Id of an element saying the selected date, read after the name. */
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  "data-testid"?: string;
}
