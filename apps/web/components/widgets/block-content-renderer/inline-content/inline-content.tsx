import InlineRun from "~/components/widgets/block-content-renderer/inline-run";
import type { InlineContentProps } from "./types";

export default function InlineContent({ content }: InlineContentProps) {
  const text = typeof content === "string" ? content : "";
  const runs: unknown[] = Array.isArray(content) ? content : [];

  return (
    <>
      {text}
      {runs.map((run, index) => (
        <InlineRun key={index} run={run} />
      ))}
    </>
  );
}
