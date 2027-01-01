export default function StatsLoading() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Loading GitHub statistics</span>
      <div className="h-24 rounded-2xl bg-muted motion-safe:animate-pulse" />
      <div className="h-64 rounded-2xl bg-muted motion-safe:animate-pulse" />
    </div>
  );
}
