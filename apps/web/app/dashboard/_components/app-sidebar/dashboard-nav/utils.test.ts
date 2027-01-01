import { describe, expect, it } from "vitest";
import { getActiveDashboardHref } from "./utils";

describe("getActiveDashboardHref", () => {
  it("lights My tasks on it, Clients on the list, and nothing inside a client", () => {
    expect(getActiveDashboardHref("/dashboard/tasks")).toBe("/dashboard/tasks");
    expect(getActiveDashboardHref("/dashboard")).toBe("/dashboard");
    expect(getActiveDashboardHref("/dashboard/acme/tasks")).toBeUndefined();
  });
});
