import BlockTableCell from "~/components/widgets/block-content-renderer/block-table-cell";
import type { BlockTableRowProps } from "./types";

export default function BlockTableRow({ cells, isHeader }: BlockTableRowProps) {
  return (
    <tr>
      {cells.map((cell, index) => (
        <BlockTableCell key={index} content={cell} isHeader={isHeader} />
      ))}
    </tr>
  );
}
