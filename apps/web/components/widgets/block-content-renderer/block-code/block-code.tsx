import {
  getPlainText,
  getString,
} from "~/components/widgets/block-content-renderer/utils";
import { FOCUS_RING } from "~/utils/focus-ring";
import type { BlockCodeProps } from "./types";

export default function BlockCode({ block }: BlockCodeProps) {
  return (
    <pre
      tabIndex={0}
      role="region"
      aria-label="Code"
      className={`overflow-x-auto rounded-lg bg-muted p-4 text-sm ${FOCUS_RING}`}
    >
      <code data-language={getString(block.props?.language) || undefined}>
        {getPlainText(block.content)}
      </code>
    </pre>
  );
}
