import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LoginCard from "./login-card";

const signInSocial = vi.hoisted(() => vi.fn());

vi.mock("~/widgets/auth/client", () => ({
  authClient: { signIn: { social: signInSocial } },
}));

describe("LoginCard", () => {
  beforeEach(() => {
    signInSocial.mockReset().mockResolvedValue({ error: null });
  });

  it("starts the Google sign-in, landing on the dashboard or back on the login", async () => {
    render(<LoginCard />);

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Continue with Google" }));

    expect(signInSocial).toHaveBeenCalledWith({
      provider: "google",
      callbackURL: "/dashboard",
      errorCallbackURL: "/login",
    });
  });

  it("re-enables the button when the sign-in can't start", async () => {
    signInSocial.mockResolvedValue({ error: { status: 500 } });
    render(<LoginCard />);
    const button = screen.getByRole("button", { name: "Continue with Google" });

    await userEvent.setup().click(button);

    await waitFor(() => expect(button).toBeEnabled());
  });

  it("explains a refused sign-in", () => {
    render(<LoginCard hasError />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "That Google account can't access the dashboard.",
    );
  });

  it("shows no error by default", () => {
    render(<LoginCard />);

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
