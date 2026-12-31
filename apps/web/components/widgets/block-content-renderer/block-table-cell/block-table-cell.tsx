import { ConditionalContainer } from "~/components/ui";
import InlineContent from "~/components/widgets/block-content-renderer/inline-content";
import { CELL_CLASS_NAME } from "./constants";
import type { BlockTableCellProps } from "./types";

export default function BlockTableCell({
  content,
  isHeader,
}: BlockTableCellProps) {
  return (
    <>
      <ConditionalContainer conditional={isHeader}>
        <th scope="col" className={CELL_CLASS_NAME}>
          <InlineContent content={content} />
        </th>
      </ConditionalContainer>
      <ConditionalContainer conditional={!isHeader}>
        <td className={CELL_CLASS_NAME}>
          <InlineContent content={content} />
        </td>
      </ConditionalContainer>
    </>
  );
}
