import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { ConditionalContainer } from "~/components/ui/conditional-container";
import Dialog from "./dialog";

describe("Dialog", () => {
  it("does not render its content when closed", () => {
    render(
      <Dialog open={false} onOpenChange={() => {}} title="Feedback">
        Dialog content
      </Dialog>,
    );

    expect(screen.queryByText("Dialog content")).not.toBeInTheDocument();
  });

  it("renders its title and content when open", () => {
    render(
      <Dialog open onOpenChange={() => {}} title="Feedback">
        Dialog content
      </Dialog>,
    );

    expect(
      screen.getByRole("heading", { name: "Feedback" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Dialog content")).toBeInTheDocument();
  });

  it("renders a visible description when provided", () => {
    render(
      <Dialog
        open
        onOpenChange={() => {}}
        title="Feedback"
        description="Tell us what went wrong"
      >
        Dialog content
      </Dialog>,
    );

    expect(screen.getByText("Tell us what went wrong")).toBeInTheDocument();
  });

  it("calls onOpenChange with false when the close button is clicked", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange} title="Feedback">
        Dialog content
      </Dialog>,
    );

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("calls onOpenChange with false when Escape is pressed", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange} title="Feedback">
        Dialog content
      </Dialog>,
    );

    await user.keyboard("{Escape}");

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("opens on its first form field, and on the first control otherwise", () => {
    const { rerender } = render(
      <Dialog open onOpenChange={() => {}} title="Feedback">
        <input aria-label="Name" />
      </Dialog>,
    );

    expect(screen.getByLabelText("Name")).toHaveFocus();

    rerender(
      <Dialog open={false} onOpenChange={() => {}} title="Feedback">
        <input aria-label="Name" />
      </Dialog>,
    );
    rerender(
      <Dialog open onOpenChange={() => {}} title="Feedback">
        <p>No fields</p>
      </Dialog>,
    );

    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
  });

  it("lets the caller choose what gets focus when it opens", () => {
    function Choice() {
      const ref = useRef<HTMLButtonElement>(null);
      return (
        <Dialog
          open
          onOpenChange={() => {}}
          title="Delete"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            ref.current?.focus();
          }}
        >
          <button>Delete</button>
          <button ref={ref}>Cancel</button>
        </Dialog>
      );
    }
    render(<Choice />);

    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
  });

  it("opens on a combobox when it is the first control", () => {
    render(
      <Dialog open onOpenChange={vi.fn()} title="Pick">
        <button role="combobox" aria-expanded="false" aria-controls="list">
          Select
        </button>
      </Dialog>,
    );

    expect(screen.getByRole("combobox")).toHaveFocus();
  });

  describe("when it closes", () => {
    function Opener({
      onCloseAutoFocus,
    }: {
      onCloseAutoFocus?: (event: Event) => void;
    }) {
      const [open, setOpen] = useState(false);
      const [showOpener, setShowOpener] = useState(true);

      function handleOpen() {
        setOpen(true);
      }

      function handleRemoveOpener() {
        setShowOpener(false);
      }

      function handleRemoveAndClose() {
        setShowOpener(false);
        setOpen(false);
      }

      return (
        <>
          <ConditionalContainer conditional={showOpener}>
            <button onClick={handleOpen}>Open it</button>
          </ConditionalContainer>
          <button onClick={handleRemoveOpener}>Remove opener</button>
          <button>Elsewhere</button>
          <Dialog
            open={open}
            onOpenChange={setOpen}
            title="Feedback"
            onCloseAutoFocus={onCloseAutoFocus}
          >
            <button onClick={handleRemoveAndClose}>Remove and close</button>
          </Dialog>
        </>
      );
    }

    function focusElsewhere(event: Event) {
      event.preventDefault();
      screen.getByRole("button", { name: "Elsewhere" }).focus();
    }

    it("gives focus back to the element that had it when it opened", async () => {
      const user = userEvent.setup();
      render(<Opener />);

      await user.click(screen.getByRole("button", { name: "Open it" }));
      await user.keyboard("{Escape}");

      await waitFor(() =>
        expect(screen.getByRole("button", { name: "Open it" })).toHaveFocus(),
      );
    });

    it("lets the caller's preventDefault win over restoring the opener", async () => {
      const user = userEvent.setup();
      render(<Opener onCloseAutoFocus={focusElsewhere} />);

      await user.click(screen.getByRole("button", { name: "Open it" }));
      await user.keyboard("{Escape}");

      await waitFor(() =>
        expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus(),
      );
    });

    it("doesn't try to focus an opener that left the page", async () => {
      const user = userEvent.setup();
      render(<Opener />);

      await user.click(screen.getByRole("button", { name: "Open it" }));
      await user.click(
        screen.getByRole("button", { name: "Remove and close" }),
      );

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(screen.queryByRole("button", { name: "Open it" })).toBeNull();
    });
  });
});
