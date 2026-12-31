import type { ReactNode } from "react";

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Called when focus is about to move into the dialog; `preventDefault()` and focus something yourself to replace the default (the first field, else the close button). */
  onOpenAutoFocus?: (event: Event) => void;
  /** Called when the dialog has closed and focus is about to move back; `preventDefault()` and focus something yourself to replace the default (the element that had focus when it opened, if still on the page). */
  onCloseAutoFocus?: (event: Event) => void;
  "data-testid"?: string;
}
