import { PULL_REQUEST_WINDOW_DAYS } from "@thera/contracts/github";
import type { TileValue } from "./types";

export const UNAVAILABLE_VALUE: TileValue = {
  value: "Unavailable",
  muted: true,
};

export const COMPUTING_VALUE: TileValue = { value: "…", valueLabel: "Loading" };

export const NO_ACTIVITY_VALUE: TileValue = { value: "—", valueLabel: "None" };

export const PULL_REQUEST_DETAIL = `Last ${PULL_REQUEST_WINDOW_DAYS} days`;

export const ISSUE_DETAIL = "Pull requests excluded";

export const COMPUTING_DETAIL = "Still computing";

export const ACTIVITY_DETAIL = "Last push";

/** Time to merge is shown in hours below this many, in days from there. */
export const HOURS_BEFORE_DAYS = 48;

export const HOURS_PER_DAY = 24;
