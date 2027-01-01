import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { ProfileForm, RepoForm, ScheduleForm } from "./mocks";

const meta = {
  title: "UI/Form",
  component: ProfileForm,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Binds fields to a react-hook-form instance validated by a zod schema (`useForm` from `~/hooks/use-form`). `Form.Input` and `Form.RadioGroup` wire the label, description and error to their control (`aria-invalid`, `aria-describedby`); a failed submit focuses the first invalid field. `Form.DatePicker`, `Form.ChipsInput` and `Form.Combobox` bind their controls the same way. `Form.Field` binds any other control through a render prop, and `Form.Error` shows a form-level error set with `form.setError('root', ...)`. Pass `getErrorMessage` to turn schema or server error keys into text.",
      },
    },
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ProfileForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The pristine form, and the same form after a failed submit, side by side. */
export const AllVariants: Story = {
  parameters: {
    controls: { disable: true },
    chromatic: { disableSnapshot: false },
  },
  render: () => (
    <div className="flex flex-col gap-8 text-foreground">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">Pristine</p>
        <ProfileForm defaultName="Ada" />
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">After a failed submit</p>
        <ProfileForm />
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getAllByRole("button", { name: "Save" })[1]);
  },
};

export const Default: Story = {
  render: () => <ProfileForm />,
};

/** Interaction test: submitting empty shows the errors and focuses the first invalid field. */
export const FocusesFirstInvalidField: Story = {
  render: () => <ProfileForm onSubmit={fn()} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    const name = await canvas.findByLabelText("Name");
    await expect(name).toHaveAttribute("aria-invalid", "true");
    await expect(name).toHaveFocus();
  },
};

/** The date picker and the chips input inside a form that saves as you type. */
export const DatePickerAndChips: Story = {
  render: () => <ScheduleForm onValidChange={fn()} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(
      canvas.getByRole("textbox", { name: "Tags" }),
      "b{Enter}",
    );

    await expect(canvas.getByText("Added b")).toBeInTheDocument();
    await expect(
      canvas.getByRole("combobox", { name: "Due date" }),
    ).toHaveAccessibleDescription("June 10th, 2026");
  },
};

/** A combobox field: submitting without a pick flags the trigger and focuses it. */
export const ComboboxField: Story = {
  render: () => <RepoForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    const trigger = canvas.getByRole("combobox", { name: /Repository/ });
    await waitFor(() => expect(trigger).toHaveFocus());
    await expect(trigger).toHaveAttribute("aria-invalid", "true");
  },
};
