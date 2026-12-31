"use client";

import { usePageTitle } from "../../_hooks/use-page-title";

export default function PageHeading() {
  const { title } = usePageTitle();

  // The editable title is a field, not a heading: this one names the page for assistive tech and
  // takes focus on arrival.
  return (
    <h1 tabIndex={-1} className="sr-only">
      {title}
    </h1>
  );
}
