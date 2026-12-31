import type { SaveStatus } from "../../_types/save-status";

export interface SaveStatusProps {
  status: SaveStatus;
  /** The title field holds something that can't be saved (blank or too long). */
  titleInvalid?: boolean;
  /** Called by the "Retry" button shown when a save failed. */
  onRetry: () => void;
}
