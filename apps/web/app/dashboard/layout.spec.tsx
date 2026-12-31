import { beforeEach, describe, expect, it, vi } from "vitest";
import DashboardLayout from "./layout";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  redirect: vi.fn((path: string) => {
    // Next's `redirect` never returns: it throws.
    throw new Error(`redirect:${path}`);
  }),
}));

vi.mock("~/utils/session", () => ({ getSessionUser: mocks.getSessionUser }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

describe("DashboardLayout", () => {
  beforeEach(() => {
    mocks.getSessionUser.mockReset();
    mocks.redirect.mockClear();
  });

  it("redirects to /login without an owner session", async () => {
    mocks.getSessionUser.mockResolvedValue(null);

    await expect(DashboardLayout({ children: null })).rejects.toThrow(
      "redirect:/login",
    );
  });

  it("renders its children for the owner", async () => {
    mocks.getSessionUser.mockResolvedValue({
      id: "1",
      email: "owner@example.com",
      name: "Owner",
    });

    await expect(DashboardLayout({ children: "page" })).resolves.toBeDefined();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
