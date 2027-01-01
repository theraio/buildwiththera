import { PAGE_TREE_SKELETON_ROWS } from "./constants";

export default function PageTreeSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-1">
      <span className="sr-only">Loading pages</span>
      {PAGE_TREE_SKELETON_ROWS.map((row) => (
        <div key={row} className="h-7 animate-pulse rounded-lg bg-muted" />
      ))}
    </div>
  );
}
