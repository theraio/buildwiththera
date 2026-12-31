import type { InlineStyle } from "~/components/widgets/block-content-renderer/types";

export interface InlineTextProps {
  text: string;
  /** The styles still to apply, outermost first. */
  styles: InlineStyle[];
}
