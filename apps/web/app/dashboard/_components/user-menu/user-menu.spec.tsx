import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import UserMenu from "./user-menu";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }),
}));
vi.mock("~/widgets/auth/client", () => ({
  authClient: { signOut: mocks.signOut },
}));

describe("UserMenu", () => {
  beforeEach(() => {
    mocks.signOut.mockReset().mockResolvedValue({});
    mocks.replace.mockReset();
    mocks.refresh.mockReset();
  });

  it("shows the account and signs out back to the login", async () => {
    const user = userEvent.setup();
    render(<UserMenu name="Owner Name" email="owner@example.com" />);

    await user.click(screen.getByRole("button", { name: "Account menu" }));
    expect(screen.getByText("owner@example.com")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/login"));
    expect(mocks.signOut).toHaveBeenCalled();
    expect(mocks.refresh).toHaveBeenCalled();
  });
});
