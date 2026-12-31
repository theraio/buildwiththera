"use client";

import { XIcon } from "~/components/icons";
import { useRef } from "react";
import DialogCore from "./dialog-core";
import { DialogProps } from "./types";

// Radix focuses the first tabbable element, which here is the close button above the content.
// A dialog holding a form should open on its first field instead.
function focusFirstField(event: Event) {
  const field = (event.currentTarget as HTMLElement).querySelector<HTMLElement>(
    "input:not([type=hidden]), textarea, select, [role=combobox]",
  );
  if (!field) return;
  event.preventDefault();
  field.focus();
}

function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  onOpenAutoFocus,
  onCloseAutoFocus,
  "data-testid": dataTestId,
}: DialogProps) {
  // Dialogs here open from state, with no Radix Trigger for it to give focus back to: remember
  // what had focus when this one opened.
  const openerRef = useRef<Element | null>(null);

  function handleOpenAutoFocus(event: Event) {
    openerRef.current = document.activeElement;
    (onOpenAutoFocus ?? focusFirstField)(event);
  }

  function handleCloseAutoFocus(event: Event) {
    // A caller's explicit focus move (`preventDefault()`) wins over restoring the opener.
    onCloseAutoFocus?.(event);
    const opener = openerRef.current;
    openerRef.current = null;
    if (event.defaultPrevented) return;
    if (opener instanceof HTMLElement && opener.isConnected) {
      event.preventDefault();
      opener.focus();
    }
  }

  return (
    <DialogCore open={open} onOpenChange={onOpenChange}>
      <DialogCore.Content
        className={className}
        data-testid={dataTestId}
        onOpenAutoFocus={handleOpenAutoFocus}
        onCloseAutoFocus={handleCloseAutoFocus}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <DialogCore.Title className="text-lg font-semibold text-foreground">
              {title}
            </DialogCore.Title>
            <DialogCore.Description
              className={
                description ? "text-sm text-muted-foreground" : "sr-only"
              }
            >
              {description ?? title}
            </DialogCore.Description>
          </div>
          <DialogCore.Close
            aria-label="Close"
            className="rounded-md p-1 text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <XIcon className="size-4" />
          </DialogCore.Close>
        </div>
        {children}
      </DialogCore.Content>
    </DialogCore>
  );
}

export default Dialog;
