export interface StatTileProps {
  label: string;
  /** What is shown: a number, a short form, or a placeholder symbol. */
  value: string;
  /** What a screen reader says instead of `value` when it isn't readable as is (`—`, `…`, `h`). */
  valueLabel?: string;
  /** Shows the value as text rather than a figure, e.g. "Unavailable". */
  muted?: boolean;
  /** What the value covers, e.g. the window. */
  detail?: string;
}
