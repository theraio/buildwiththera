import type { SaveStatus } from "~/app/dashboard/_types/save-status";

export interface SaveStatusProps {
  status: SaveStatus;
  /** A field holds something that can't be saved (blank, too long), so edits are being held back. */
  invalid?: boolean;
  /** Called by the "Retry" button shown when a save failed. */
  onRetry: () => void;
}
