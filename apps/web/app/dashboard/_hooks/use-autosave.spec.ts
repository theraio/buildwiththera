import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAutosave } from "./use-autosave";

type Patch = { title?: string; content?: string[] };

const save = vi.fn<(patch: Patch) => Promise<unknown>>();

function setup(delayMs?: number, invalid?: boolean) {
  return renderHook(() => useAutosave<Patch>({ save, delayMs, invalid }));
}

/** Lets pending promise callbacks (the save's `await`s) run. */
const settle = () => act(() => vi.advanceTimersByTimeAsync(0));

describe("useAutosave", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    save.mockReset().mockResolvedValue(undefined);
  });
  afterEach(() => vi.useRealTimers());

  it("saves once, 1 s after the last edit, with the edits merged", async () => {
    const { result } = setup();

    act(() => result.current.schedule({ content: ["a"] }));
    await act(() => vi.advanceTimersByTimeAsync(600));
    act(() => result.current.schedule({ content: ["a", "b"], title: "T" }));
    await act(() => vi.advanceTimersByTimeAsync(999));

    expect(save).not.toHaveBeenCalled();
    expect(result.current.status).toBe("saving");

    await act(() => vi.advanceTimersByTimeAsync(1));

    expect(save).toHaveBeenCalledOnce();
    expect(save).toHaveBeenCalledWith({ content: ["a", "b"], title: "T" });
    expect(result.current.status).toBe("saved");
  });

  it("flushes the pending edits right away", async () => {
    const { result } = setup();

    act(() => result.current.schedule({ content: ["a"] }));
    await act(() => result.current.flush());

    expect(save).toHaveBeenCalledWith({ content: ["a"] });
    expect(result.current.status).toBe("saved");
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(save).toHaveBeenCalledOnce();
  });

  it("flushes the pending edits when the component unmounts", async () => {
    const { result, unmount } = setup();

    act(() => result.current.schedule({ title: "Bye" }));
    unmount();
    await settle();

    expect(save).toHaveBeenCalledWith({ title: "Bye" });
  });

  it("flushes when the tab is hidden", async () => {
    const { result } = setup();
    act(() => result.current.schedule({ title: "Hidden" }));
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");

    document.dispatchEvent(new Event("visibilitychange"));
    await settle();

    expect(save).toHaveBeenCalledWith({ title: "Hidden" });
    vi.restoreAllMocks();
  });

  it("does nothing when nothing changed", async () => {
    const { result, unmount } = setup();

    await act(() => result.current.flush());
    unmount();
    await settle();

    expect(save).not.toHaveBeenCalled();
  });

  it("reports a failed save and retries it, edits intact", async () => {
    save.mockRejectedValueOnce(new Error("network"));
    const { result } = setup();

    act(() => result.current.schedule({ content: ["a"] }));
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(result.current.status).toBe("error");

    await act(() => result.current.flush());

    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith({ content: ["a"] });
    expect(result.current.status).toBe("saved");
  });

  it("keeps the failed edits when the user keeps typing", async () => {
    save.mockRejectedValueOnce(new Error("network"));
    const { result } = setup();

    act(() => result.current.schedule({ title: "T", content: ["a"] }));
    await act(() => vi.advanceTimersByTimeAsync(1000));
    act(() => result.current.schedule({ content: ["a", "b"] }));
    await act(() => vi.advanceTimersByTimeAsync(1000));

    expect(save).toHaveBeenLastCalledWith({ title: "T", content: ["a", "b"] });
    expect(result.current.status).toBe("saved");
  });

  it("sends edits made during a save after it, never two at once", async () => {
    let finishFirst!: () => void;
    save.mockImplementationOnce(
      () => new Promise<void>((resolve) => (finishFirst = resolve)),
    );
    const { result } = setup();

    act(() => result.current.schedule({ content: ["a"] }));
    await act(() => vi.advanceTimersByTimeAsync(1000));
    act(() => result.current.schedule({ content: ["a", "b"] }));
    await act(() => vi.advanceTimersByTimeAsync(1000));

    expect(save).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe("saving");

    await act(async () => finishFirst());
    await settle();

    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith({ content: ["a", "b"] });
    expect(result.current.status).toBe("saved");
  });

  it("asks before the tab closes while the form holds edits it can't save", () => {
    setup(undefined, true);
    const event = new Event("beforeunload", { cancelable: true });

    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  it("asks before the tab closes while a change is unsaved, and not otherwise", async () => {
    const { result } = setup();
    const closing = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };

    expect(closing()).toBe(false);

    act(() => result.current.schedule({ title: "T" }));
    expect(closing()).toBe(true);

    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(closing()).toBe(false);
  });

  it("keeps asking while a failed save is still unsaved", async () => {
    save.mockRejectedValue(new Error("network"));
    const { result } = setup();

    act(() => result.current.schedule({ title: "T" }));
    await act(() => vi.advanceTimersByTimeAsync(1000));

    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});
