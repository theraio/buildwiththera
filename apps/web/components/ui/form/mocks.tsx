import { z } from "zod";
import { useForm } from "~/hooks/use-form";
import Form from "./form";

export const PROFILE_SCHEMA = z.object({
  name: z.string().min(1, "name.required"),
  email: z.email("email.invalid"),
  plan: z.enum(["free", "pro"]),
});

export const PLAN_ITEMS = [
  { value: "free", label: "Free" },
  { value: "pro", label: "Pro" },
];

export const ERROR_TEXTS: Record<string, string> = {
  "name.required": "Enter a name.",
  "email.invalid": "Enter a valid email address.",
  "profile.failed": "Saving failed. Try again.",
};

interface ProfileFormProps {
  onSubmit?: (values: z.output<typeof PROFILE_SCHEMA>) => void;
  defaultName?: string;
  withErrorText?: boolean;
}

/** A form with one of each field, for specs and stories. */
export function ProfileForm({
  onSubmit,
  defaultName = "",
  withErrorText = true,
}: ProfileFormProps) {
  const form = useForm({
    schema: PROFILE_SCHEMA,
    defaultValues: { name: defaultName, email: "", plan: "free" },
  });

  return (
    <Form
      form={form}
      onSubmit={(values) => onSubmit?.(values)}
      getErrorMessage={withErrorText ? (key) => ERROR_TEXTS[key] : undefined}
      className="flex w-80 flex-col gap-4"
    >
      <Form.Input
        name="name"
        label="Name"
        description="As shown on invoices."
      />
      <Form.Input name="email" label="Email" type="email" />
      <Form.RadioGroup name="plan" label="Plan" items={PLAN_ITEMS} />
      <Form.Error />
      <button
        type="button"
        onClick={() => form.setError("root", { message: "profile.failed" })}
      >
        Fail
      </button>
      <button type="submit">Save</button>
    </Form>
  );
}

/** A form whose field is also described by text outside the form, besides its own error. */
export function DescribedByForm() {
  const form = useForm({
    schema: z.object({ name: z.string().min(1, "name.required") }),
    defaultValues: { name: "" },
  });

  return (
    <>
      <p id="outside-note">Names are public.</p>
      <Form
        form={form}
        onSubmit={() => undefined}
        getErrorMessage={() => "Enter a name."}
      >
        <Form.Input name="name" label="Name" aria-describedby="outside-note" />
        <button type="submit">Save</button>
      </Form>
    </>
  );
}

/** A form whose only field is a radio group with nothing picked, so it fails until one is. */
export function RequiredPlanForm() {
  const form = useForm({
    schema: z.object({ plan: z.string().min(1, "plan.required") }),
    defaultValues: { plan: "" },
  });

  return (
    <Form
      form={form}
      onSubmit={() => undefined}
      getErrorMessage={() => "Pick a plan."}
    >
      <Form.RadioGroup name="plan" label="Plan" items={PLAN_ITEMS} />
      <button type="submit">Save</button>
    </Form>
  );
}

interface AutosaveFormProps {
  onValidChange: (values: { title: string }) => void;
  onBlur?: () => void;
}

/** A form that saves as you type: one title, with its label hidden. */
export function AutosaveForm({ onValidChange, onBlur }: AutosaveFormProps) {
  const form = useForm({
    schema: z.object({ title: z.string().trim().min(1, "title.required") }),
    defaultValues: { title: "Plan" },
  });

  return (
    <Form
      form={form}
      onSubmit={() => undefined}
      onValidChange={onValidChange}
      getErrorMessage={(key) => ERROR_TEXTS[key] ?? "Enter a title."}
    >
      <Form.Input name="title" label="Title" hideLabel onBlur={onBlur} />
      <button type="button" onClick={() => form.setValue("title", "From code")}>
        Set
      </button>
    </Form>
  );
}

export const SCHEDULE_SCHEMA = z.object({
  due: z.string().nullable(),
  tags: z.array(z.string().max(3, "tags.long")),
});

interface ScheduleFormProps {
  onValidChange: (values: z.output<typeof SCHEDULE_SCHEMA>) => void;
  /** Most tags the field takes; the schema itself has no limit. */
  max?: number;
}

/** A form that saves as you type: a due day and a list of tags of up to three characters. */
export function ScheduleForm({ onValidChange, max }: ScheduleFormProps) {
  const form = useForm({
    schema: SCHEDULE_SCHEMA,
    defaultValues: { due: "2026-06-10", tags: ["a"] },
  });

  return (
    <Form
      form={form}
      onSubmit={() => undefined}
      onValidChange={onValidChange}
      getErrorMessage={() => "Tags have up to 3 characters."}
    >
      <Form.DatePicker name="due" label="Due date" placeholder="No due date" />
      <Form.ChipsInput
        name="tags"
        label="Tags"
        itemName="tag"
        max={max}
        description="Press Enter to add a tag."
      />
    </Form>
  );
}

/** A form whose only field is a date picker with no day picked, so it fails until one is. */
export function RequiredDueForm() {
  const form = useForm({
    schema: z.object({ due: z.string().min(1, "due.required") }),
    defaultValues: { due: "" },
  });

  return (
    <Form
      form={form}
      onSubmit={() => undefined}
      getErrorMessage={() => "Pick a day."}
    >
      <Form.DatePicker name="due" label="Due date" placeholder="No due date" />
      <button type="submit">Save</button>
    </Form>
  );
}

export const REPO_ITEMS = [
  { value: "acme/web", label: "acme/web" },
  { value: "acme/api", label: "acme/api" },
];

export const REPO_SCHEMA = z.object({
  repo: z.string().min(1, "repo.required"),
});

interface RepoFormProps {
  onSubmit?: (values: z.output<typeof REPO_SCHEMA>) => void;
}

/** A form whose only field is a combobox with nothing picked, so it fails until one is. */
export function RepoForm({ onSubmit }: RepoFormProps) {
  const form = useForm({ schema: REPO_SCHEMA, defaultValues: { repo: "" } });

  return (
    <Form
      form={form}
      onSubmit={(values) => onSubmit?.(values)}
      getErrorMessage={() => "Pick a repository."}
      className="flex w-80 flex-col gap-4"
    >
      <Form.Combobox
        name="repo"
        label="Repository"
        options={REPO_ITEMS}
        placeholder="Select a repository"
        description="Only repositories the app can see."
      />
      <button type="submit">Save</button>
    </Form>
  );
}

export const TRIAGE_SCHEMA = z.object({
  priority: z.string().min(1),
  tags: z.array(z.string()),
});

export const PRIORITY_OPTIONS = [
  { value: "low", label: "Low" },
  { value: "high", label: "High" },
];

interface TriageFormProps {
  onSubmit?: (values: z.infer<typeof TRIAGE_SCHEMA>) => void;
}

export function TriageForm({ onSubmit }: TriageFormProps) {
  const form = useForm({
    schema: TRIAGE_SCHEMA,
    defaultValues: { priority: "low", tags: [] },
  });

  return (
    <Form
      form={form}
      onSubmit={(values) => onSubmit?.(values)}
      className="flex w-80 flex-col gap-4"
    >
      <Form.Select
        name="priority"
        label="Priority"
        options={PRIORITY_OPTIONS}
        description="How soon it matters."
      />
      <Form.TagsSelect name="tags" label="Tags" options={["bug", "ui"]} />
      <button type="submit">Save</button>
    </Form>
  );
}
