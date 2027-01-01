import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useSelectedTask } from "./use-selected-task";

const nav = vi.hoisted(() => ({ search: "" }));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(nav.search),
}));

describe("useSelectedTask", () => {
  afterEach(() => {
    nav.search = "";
    window.history.replaceState(null, "", "/");
  });

  it("opens the task a shared URL names", () => {
    nav.search = "?view=list&task=abc";
    const { result } = renderHook(() => useSelectedTask());

    expect(result.current[0]).toBe("abc");
  });

  it("writes the open task into the URL and removes it on close, keeping the rest", () => {
    window.history.replaceState(null, "", "/dashboard/acme/tasks?view=list");
    const { result } = renderHook(() => useSelectedTask());

    act(() => result.current[1]("abc"));
    expect(result.current[0]).toBe("abc");
    expect(window.location.search).toBe("?view=list&task=abc");

    act(() => result.current[1](undefined));
    expect(result.current[0]).toBeUndefined();
    expect(window.location.search).toBe("?view=list");
  });
});
