/** Shared by every row and the header of each status group, so the columns line up. */
export const TASK_LIST_GRID =
  "grid min-w-[46rem] grid-cols-[2rem_minmax(0,1fr)_8rem_11rem_6.5rem_3rem_2.5rem] items-center gap-x-3";

/** The header row's column names, after the grip column. */
export const TASK_LIST_COLUMNS = [
  "Name",
  "Priority",
  "Tags",
  "Due date",
  "Comments",
] as const;
