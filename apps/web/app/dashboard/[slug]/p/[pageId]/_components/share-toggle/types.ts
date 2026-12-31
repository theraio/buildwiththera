export interface ShareToggleProps {
  shared: boolean;
  /** Disables the toggle while the change is being saved. */
  pending: boolean;
  onToggle: () => void;
}
