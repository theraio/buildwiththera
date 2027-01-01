import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeTask } from "~/app/dashboard/_mocks/tasks";
import TaskDragPreview from "./task-drag-preview";

describe("TaskDragPreview", () => {
  it("shows nothing without a dragged task", () => {
    const { container } = render(<TaskDragPreview view="board" />);

    expect(container).toBeEmptyDOMElement();
  });

  it("shows the dragged card, hidden from assistive tech", () => {
    const { container } = render(
      <TaskDragPreview
        task={makeTask({ id: "t1", title: "Ship it" })}
        view="board"
      />,
    );

    expect(screen.getByText("Ship it").closest("[aria-hidden]")).not.toBeNull();
    // aria-hidden hides roles from queries, so look for what could take focus instead.
    expect(
      container.querySelector('button[tabindex="0"], a[href], [tabindex="0"]'),
    ).toBeNull();
  });
});
