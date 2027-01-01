export interface LeadSectionProps {
  title: string;
  /** The section is hidden when this is empty. */
  text: string | null;
  /** A second, quieter line under the text. */
  note?: string | null;
}
