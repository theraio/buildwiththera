import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AutosaveForm, ProfileForm, RequiredPlanForm } from "./mocks";

/**
 * Records what a screen reader would find on a field the moment it takes focus.
 *
 * @param field - The field to watch.
 * @param owner - The element carrying the `aria-*` attributes, when it isn't the field (a radio group).
 * @returns What the field's `aria-invalid` and the elements `aria-describedby` points to said at focus.
 */
function recordFocus(field: HTMLElement, owner: HTMLElement = field) {
  const seen = { invalid: null as string | null, description: "" };

  field.addEventListener("focus", () => {
    seen.invalid = owner.getAttribute("aria-invalid");
    seen.description = (owner.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ");
  });

  return seen;
}

describe("Form", () => {
  it("matches its snapshot", () => {
    const { container } = render(<ProfileForm />);

    expect(container).toMatchSnapshot();
  });

  it("labels each field and links its description", () => {
    render(<ProfileForm />);

    expect(screen.getByLabelText("Name")).toHaveAccessibleDescription(
      "As shown on invoices.",
    );
    expect(
      screen.getByRole("radiogroup", { name: "Plan" }),
    ).toBeInTheDocument();
  });

  it("submits the validated values", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<ProfileForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText("Name"), "Ada");
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.click(screen.getByRole("radio", { name: "Pro" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        name: "Ada",
        email: "ada@example.com",
        plan: "pro",
      }),
    );
  });

  it("flags invalid fields, links their errors and focuses the first one", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<ProfileForm onSubmit={onSubmit} />);
    const name = screen.getByLabelText("Name");
    const atFocus = recordFocus(name);

    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(name).toHaveAttribute("aria-invalid", "true"));
    expect(name).toHaveAccessibleDescription(
      "As shown on invoices. Enter a name.",
    );
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
      "Enter a valid email address.",
    );
    expect(name).toHaveFocus();
    expect(atFocus.invalid).toBe("true");
    expect(atFocus.description).toContain("Enter a name.");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("leaves focus alone while the user fixes a field after a failed submit", async () => {
    const user = userEvent.setup();
    render(<ProfileForm />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.type(screen.getByLabelText("Name"), "Ada");

    await waitFor(() =>
      expect(screen.getByLabelText("Name")).not.toHaveAttribute("aria-invalid"),
    );
    expect(screen.getByLabelText("Email")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText("Name")).toHaveFocus();
  });

  it("marks and focuses a required radio group that has no choice", async () => {
    const user = userEvent.setup();
    render(<RequiredPlanForm />);
    const group = screen.getByRole("radiogroup", { name: "Plan" });
    const free = screen.getByRole("radio", { name: "Free" });
    const atFocus = recordFocus(free, group);

    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(group).toHaveAttribute("aria-invalid", "true"));
    expect(group).toHaveAccessibleDescription("Pick a plan.");
    expect(free).toHaveFocus();
    expect(atFocus.invalid).toBe("true");
    expect(atFocus.description).toBe("Pick a plan.");
  });

  it("shows the message as it is without a getErrorMessage", async () => {
    const user = userEvent.setup();
    render(<ProfileForm withErrorText={false} />);

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("name.required")).toBeInTheDocument();
  });

  it("announces a form-level error", async () => {
    const user = userEvent.setup();
    render(<ProfileForm />);

    await user.click(screen.getByRole("button", { name: "Fail" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Saving failed. Try again.",
    );
  });

  it("leaves a submit-validated field's error to the focus move, not a live region", async () => {
    const user = userEvent.setup();
    render(<ProfileForm />);

    await user.click(screen.getByRole("button", { name: "Save" }));

    await screen.findByText("Enter a name.");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("clears an error once the field is valid again", async () => {
    const user = userEvent.setup();
    render(<ProfileForm />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.type(screen.getByLabelText("Name"), "Ada");

    await waitFor(() =>
      expect(screen.getByLabelText("Name")).not.toHaveAttribute("aria-invalid"),
    );
  });

  describe("saving as you type", () => {
    it("hands over the schema's output after each valid edit", async () => {
      const onValidChange = vi.fn();
      const user = userEvent.setup();
      render(<AutosaveForm onValidChange={onValidChange} />);

      await user.type(screen.getByLabelText("Title"), " ");
      await waitFor(() =>
        expect(onValidChange).toHaveBeenLastCalledWith({ title: "Plan" }),
      );
      await user.type(screen.getByLabelText("Title"), "B");

      await waitFor(() =>
        expect(onValidChange).toHaveBeenLastCalledWith({ title: "Plan B" }),
      );
    });

    it("flags an invalid edit as it happens, without calling back or moving focus", async () => {
      const onValidChange = vi.fn();
      const user = userEvent.setup();
      render(<AutosaveForm onValidChange={onValidChange} />);
      const title = screen.getByLabelText("Title");

      await user.clear(title);

      await waitFor(() =>
        expect(title).toHaveAttribute("aria-invalid", "true"),
      );
      expect(title).toHaveAccessibleDescription("Enter a title.");
      expect(title).toHaveFocus();
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Enter a title.",
      );
      expect(onValidChange).not.toHaveBeenCalled();

      await user.type(title, "A");

      await waitFor(() => expect(title).not.toHaveAttribute("aria-invalid"));
      expect(onValidChange).toHaveBeenLastCalledWith({ title: "A" });
    });

    it("ignores values set from code", async () => {
      const onValidChange = vi.fn();
      const user = userEvent.setup();
      render(<AutosaveForm onValidChange={onValidChange} />);

      await user.click(screen.getByRole("button", { name: "Set" }));

      expect(screen.getByLabelText("Title")).toHaveValue("From code");
      expect(onValidChange).not.toHaveBeenCalled();
    });
  });

  it("keeps a hidden label for assistive tech, and passes blur on to the caller", async () => {
    const onBlur = vi.fn();
    const user = userEvent.setup();
    render(<AutosaveForm onValidChange={vi.fn()} onBlur={onBlur} />);

    expect(screen.getByText("Title")).toHaveClass("sr-only");
    await user.click(screen.getByLabelText("Title"));
    await user.tab();

    expect(onBlur).toHaveBeenCalledOnce();
  });
});
