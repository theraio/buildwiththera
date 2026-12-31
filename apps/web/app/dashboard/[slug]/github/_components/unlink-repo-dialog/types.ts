export interface UnlinkRepoDialogProps {
  /** The repository being unlinked; the dialog is open while there is one. */
  repo?: { owner: string; name: string };
  onOpenChange: (open: boolean) => void;
  /** Called when focus is about to move back after the dialog closed; `preventDefault()` to place it yourself. */
  onCloseAutoFocus?: (event: Event) => void;
  pending: boolean;
  /** Why the last unlink failed, if it did. */
  error?: string;
  onConfirm: () => void;
}
