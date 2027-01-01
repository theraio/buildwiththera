import StatTile from "~/app/dashboard/[slug]/github/_components/stat-tile";
import type { MetricTilesProps } from "./types";
import { getMetricTiles } from "./utils";

export default function MetricTiles({ metrics }: MetricTilesProps) {
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {getMetricTiles(metrics).map((tile) => (
        <StatTile key={tile.label} {...tile} />
      ))}
    </dl>
  );
}
