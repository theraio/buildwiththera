import BlockTableRow from "~/components/widgets/block-content-renderer/block-table-row";
import { getTable } from "~/components/widgets/block-content-renderer/utils";
import { FOCUS_RING } from "~/utils/focus-ring";
import type { BlockTableProps } from "./types";

export default function BlockTable({ block }: BlockTableProps) {
  const { headerRows, rows } = getTable(block.content);

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Table"
      className={`overflow-x-auto ${FOCUS_RING}`}
    >
      <table className="w-full border-collapse text-sm">
        <tbody>
          {rows.map((cells, index) => (
            <BlockTableRow
              key={index}
              cells={cells}
              isHeader={index < headerRows}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
