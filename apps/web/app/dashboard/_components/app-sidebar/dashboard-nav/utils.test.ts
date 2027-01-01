import { describe, expect, it } from "vitest";
import { getActiveDashboardHref } from "./utils";

describe("getActiveDashboardHref", () => {
  it("lights My tasks and Leads on theirs, Clients on the list, and nothing inside a client", () => {
    expect(getActiveDashboardHref("/dashboard/tasks")).toBe("/dashboard/tasks");
    expect(getActiveDashboardHref("/dashboard")).toBe("/dashboard");
    expect(getActiveDashboardHref("/dashboard/leads")).toBe("/dashboard/leads");
    expect(getActiveDashboardHref("/dashboard/leads/1")).toBe(
      "/dashboard/leads",
    );
    expect(getActiveDashboardHref("/dashboard/acme/tasks")).toBeUndefined();
  });
});
