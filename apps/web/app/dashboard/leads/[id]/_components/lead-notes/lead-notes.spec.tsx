import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  resetTrpcMocks,
  trpcError,
  trpcMocks,
} from "~/app/dashboard/_mocks/trpc";
import LeadNotes from "./lead-notes";

vi.mock(
  "~/widgets/trpc/client",
  async () => (await import("~/app/dashboard/_mocks/trpc")).trpcModuleMock,
);

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe("LeadNotes", () => {
  beforeEach(() => {
    resetTrpcMocks();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it("shows the saved notes in a labelled field", () => {
    render(<LeadNotes lead={{ id: "7", notes: "Call Monday" }} />);

    expect(screen.getByLabelText("Notes")).toHaveValue("Call Monday");
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
  });

  it("saves the notes once typing pauses and refreshes the lead", async () => {
    trpcMocks.leadUpdate.mockResolvedValue({});
    render(<LeadNotes lead={{ id: "7", notes: "" }} />);

    fireEvent.change(screen.getByLabelText("Notes"), {
      target: { value: "Call Monday" },
    });
    expect(screen.getByText("Saving…")).toBeVisible();
    expect(trpcMocks.leadUpdate).not.toHaveBeenCalled();

    await wait(1000);

    expect(trpcMocks.leadUpdate).toHaveBeenCalledTimes(1);
    expect(trpcMocks.leadUpdate).toHaveBeenCalledWith({
      id: "7",
      notes: "Call Monday",
    });
    expect(trpcMocks.invalidate).toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
  });

  it("offers a retry when saving fails", async () => {
    trpcMocks.leadUpdate.mockRejectedValueOnce(trpcError("common.internal"));
    trpcMocks.leadUpdate.mockResolvedValue({});
    render(<LeadNotes lead={{ id: "7", notes: "" }} />);

    fireEvent.change(screen.getByLabelText("Notes"), {
      target: { value: "Call Monday" },
    });
    await wait(1000);

    expect(screen.getByRole("alert")).toHaveTextContent("aren't saved");

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await wait(0);

    expect(trpcMocks.leadUpdate).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
  });

  it("caps the notes at the maximum length", () => {
    render(<LeadNotes lead={{ id: "7", notes: "" }} />);

    expect(screen.getByLabelText("Notes")).toHaveAttribute(
      "maxlength",
      "10000",
    );
  });
});
