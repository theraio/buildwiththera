export interface AccessListProps {
  clientId: string;
  /** Called after an email was removed, so focus can go somewhere that still exists. */
  onRemoved: () => void;
}
