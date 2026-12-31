import type { BlockCheckboxProps } from "./types";

export default function BlockCheckbox({ checked }: BlockCheckboxProps) {
  return (
    <>
      <span aria-hidden>{checked ? "☑ " : "☐ "}</span>
      <span className="sr-only">{checked ? "Done: " : "To do: "}</span>
    </>
  );
}
