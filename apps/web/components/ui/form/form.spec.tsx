import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  AutosaveForm,
  DescribedByForm,
  ProfileForm,
  RequiredDueForm,
  RepoForm,
  RequiredPlanForm,
  ScheduleForm,
  TriageForm,
} from "./mocks";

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

  it("describes a field with the text it points at as well as its own error", async () => {
    const user = userEvent.setup();
    render(<DescribedByForm />);
    const name = screen.getByLabelText("Name");
    expect(name).toHaveAccessibleDescription("Names are public.");

    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(name).toHaveAccessibleDescription(
        "Names are public. Enter a name.",
      ),
    );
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

  it("announces a submit-validated field's error, mounted with its text", async () => {
    const user = userEvent.setup();
    render(<ProfileForm />);

    await user.click(screen.getByRole("button", { name: "Save" }));

    const alerts = await screen.findAllByRole("alert");
    expect(alerts.map((alert) => alert.textContent)).toEqual([
      "Enter a name.",
      "Enter a valid email address.",
    ]);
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

  describe("date picker and chips fields", () => {
    it("names the date picker with its label and reads the day as its description", () => {
      render(<ScheduleForm onValidChange={vi.fn()} />);

      const due = screen.getByRole("combobox", { name: "Due date" });
      expect(due).toHaveTextContent("June 10th, 2026");
      expect(due).toHaveAccessibleDescription("June 10th, 2026");
    });

    it("saves the picked day as YYYY-MM-DD, and null once cleared", async () => {
      const onValidChange = vi.fn();
      const user = userEvent.setup();
      render(<ScheduleForm onValidChange={onValidChange} />);

      await user.click(screen.getByRole("combobox", { name: "Due date" }));
      await user.click(screen.getByRole("button", { name: /15th/ }));

      await waitFor(() =>
        expect(onValidChange).toHaveBeenLastCalledWith({
          due: "2026-06-15",
          tags: ["a"],
        }),
      );
      expect(screen.getByRole("combobox", { name: "Due date" })).toHaveFocus();

      await user.click(screen.getByRole("button", { name: "Clear date" }));

      await waitFor(() =>
        expect(onValidChange).toHaveBeenLastCalledWith({
          due: null,
          tags: ["a"],
        }),
      );
      expect(screen.getByRole("combobox", { name: "Due date" })).toHaveFocus();
      expect(
        screen.getByRole("combobox", { name: "Due date" }),
      ).toHaveAccessibleDescription("No due date");
    });

    it("flags an unpicked required day, links its error and focuses the trigger", async () => {
      const user = userEvent.setup();
      render(<RequiredDueForm />);
      const due = screen.getByRole("combobox", { name: "Due date" });
      const atFocus = recordFocus(due);

      await user.click(screen.getByRole("button", { name: "Save" }));

      await waitFor(() => expect(due).toHaveAttribute("aria-invalid", "true"));
      expect(due).toHaveAccessibleDescription("Pick a day. No due date");
      expect(due).toHaveFocus();
      expect(atFocus.invalid).toBe("true");
      expect(await screen.findByRole("alert")).toHaveTextContent("Pick a day.");
    });

    it("adds and removes chips, linking the field's description", async () => {
      const onValidChange = vi.fn();
      const user = userEvent.setup();
      render(<ScheduleForm onValidChange={onValidChange} />);
      const input = screen.getByRole("textbox", { name: "Tags" });

      expect(input).toHaveAccessibleDescription("Press Enter to add a tag.");
      await user.type(input, "b{Enter}");

      expect(screen.getByText("Added b")).toBeInTheDocument();
      await waitFor(() =>
        expect(onValidChange).toHaveBeenLastCalledWith({
          due: "2026-06-10",
          tags: ["a", "b"],
        }),
      );

      await user.click(screen.getByRole("button", { name: "Remove tag a" }));

      expect(screen.getByText("Removed a")).toBeInTheDocument();
      expect(input).toHaveFocus();
      await waitFor(() =>
        expect(onValidChange).toHaveBeenLastCalledWith({
          due: "2026-06-10",
          tags: ["b"],
        }),
      );
    });

    it("announces the error of one chip as it appears and doesn't save the list", async () => {
      const onValidChange = vi.fn();
      const user = userEvent.setup();
      render(<ScheduleForm onValidChange={onValidChange} />);
      const input = screen.getByRole("textbox", { name: "Tags" });

      await user.type(input, "abcd{Enter}");

      // The error is of one item, which react-hook-form reports as an array.
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Tags have up to 3 characters.",
      );
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveAccessibleDescription(
        "Press Enter to add a tag. Tags have up to 3 characters.",
      );
      expect(input).toHaveFocus();
      expect(onValidChange).not.toHaveBeenCalled();

      await user.click(screen.getByRole("button", { name: "Remove tag abcd" }));

      await waitFor(() => expect(input).not.toHaveAttribute("aria-invalid"));
    });

    it("lets the chips input refuse a tag past its maximum", async () => {
      const onValidChange = vi.fn();
      const user = userEvent.setup();
      render(<ScheduleForm onValidChange={onValidChange} max={1} />);

      await user.type(
        screen.getByRole("textbox", { name: "Tags" }),
        "b{Enter}",
      );

      expect(screen.getByRole("status")).toHaveTextContent("Up to 1 tag");
      expect(onValidChange).not.toHaveBeenCalled();
    });
  });

  describe("combobox field", () => {
    it("names the trigger with its label and its own text, and links its description", async () => {
      const user = userEvent.setup();
      render(<RepoForm />);
      const trigger = screen.getByRole("combobox", { name: /Repository/ });

      expect(trigger).toHaveAttribute(
        "aria-labelledby",
        expect.stringMatching(new RegExp(`-label ${trigger.id}$`)),
      );
      expect(trigger).toHaveTextContent("Select a repository");
      expect(trigger).toHaveAccessibleDescription(
        "Only repositories the app can see.",
      );

      await user.click(trigger);
      await user.click(screen.getByRole("option", { name: "acme/api" }));

      expect(trigger).toHaveTextContent("acme/api");
    });

    it("submits the picked value", async () => {
      const onSubmit = vi.fn();
      const user = userEvent.setup();
      render(<RepoForm onSubmit={onSubmit} />);

      await user.click(screen.getByRole("combobox", { name: /Repository/ }));
      await user.click(screen.getByRole("option", { name: "acme/web" }));
      await user.click(screen.getByRole("button", { name: "Save" }));

      await waitFor(() =>
        expect(onSubmit).toHaveBeenCalledWith({ repo: "acme/web" }),
      );
    });

    it("flags an unpicked field, links its error and focuses the trigger", async () => {
      const onSubmit = vi.fn();
      const user = userEvent.setup();
      render(<RepoForm onSubmit={onSubmit} />);
      const trigger = screen.getByRole("combobox", { name: /Repository/ });
      const atFocus = recordFocus(trigger);

      await user.click(screen.getByRole("button", { name: "Save" }));

      await waitFor(() =>
        expect(trigger).toHaveAttribute("aria-invalid", "true"),
      );
      expect(trigger).toHaveAccessibleDescription(
        "Only repositories the app can see. Pick a repository.",
      );
      expect(trigger).toHaveFocus();
      expect(atFocus.invalid).toBe("true");
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Pick a repository.",
      );
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  describe("select and tags fields", () => {
    it("names each trigger with its label and links the select's description", () => {
      render(<TriageForm />);

      const priority = screen.getByRole("combobox", { name: "Priority" });
      expect(priority).toHaveTextContent("Low");
      expect(priority).toHaveAccessibleDescription("How soon it matters.");
      expect(screen.getByRole("combobox", { name: "Tags" })).toHaveTextContent(
        "Empty",
      );
    });

    it("submits the picked option and the chosen tags", async () => {
      const onSubmit = vi.fn();
      const user = userEvent.setup();
      render(<TriageForm onSubmit={onSubmit} />);

      await user.click(screen.getByRole("combobox", { name: "Priority" }));
      await user.click(screen.getByRole("option", { name: "High" }));
      await user.click(screen.getByRole("combobox", { name: "Tags" }));
      await user.click(screen.getByRole("option", { name: "ui" }));
      await user.keyboard("{Escape}");
      await user.click(screen.getByRole("button", { name: "Save" }));

      await waitFor(() =>
        expect(onSubmit).toHaveBeenCalledWith({
          priority: "high",
          tags: ["ui"],
        }),
      );
    });
  });
});
