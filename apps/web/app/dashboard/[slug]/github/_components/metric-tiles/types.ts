import type { GithubMetrics } from "@thera/contracts/github";
import type { StatTileProps } from "~/app/dashboard/[slug]/github/_components/stat-tile";

export interface MetricTilesProps {
  metrics: GithubMetrics;
}

/** What a tile shows as its figure. */
export type TileValue = Pick<StatTileProps, "value" | "valueLabel" | "muted">;

/** A merge time as the short text shown and the words a screen reader says. */
export interface MergeTime {
  text: string;
  label: string;
}
