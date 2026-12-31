"use client";

import { useEffect } from "react";
import { consumeHeadingFocusRequest } from "../../_utils/focus-request";

export default function FocusOnArrival() {
  useEffect(() => {
    if (!consumeHeadingFocusRequest()) return;
    // After a tick, so a closing dialog's focus restore doesn't win.
    const timer = setTimeout(
      () => document.querySelector<HTMLElement>("main h1")?.focus(),
      0,
    );
    return () => clearTimeout(timer);
  }, []);

  return null;
}
