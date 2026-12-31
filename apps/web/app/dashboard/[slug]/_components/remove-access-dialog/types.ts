import type { Access } from "@thera/contracts/access";

export interface RemoveAccessDialogProps {
  /** The email to remove, or `null` while the dialog is closed. */
  access: Pick<Access, "id" | "email"> | null;
  clientId: string;
  onClose: () => void;
  /** Called after the email is gone, so the page can put focus somewhere that still exists. */
  onRemoved: () => void;
}
