import { OTP_INVALID_CODE } from "@thera/contracts/auth";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PortalSignIn from "./portal-sign-in";

const auth = vi.hoisted(() => ({
  sendVerificationOtp: vi.fn(),
  signInEmailOtp: vi.fn(),
}));

vi.mock("~/widgets/auth/client", () => ({
  authClient: {
    emailOtp: { sendVerificationOtp: auth.sendVerificationOtp },
    signIn: { emailOtp: auth.signInEmailOtp },
  },
}));

describe("PortalSignIn", () => {
  const onSignedIn = vi.fn();

  beforeEach(() => {
    auth.sendVerificationOtp.mockReset().mockResolvedValue({ error: null });
    auth.signInEmailOtp.mockReset().mockResolvedValue({ error: null });
    onSignedIn.mockReset();
  });

  async function requestCode(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText("Email"), " Ana@Acme.com ");
    await user.click(screen.getByRole("button", { name: "Send code" }));
  }

  it("asks for the email first, with a labelled field", () => {
    render(<PortalSignIn focusHeading={false} onSignedIn={onSignedIn} />);

    expect(
      screen.getByRole("heading", { name: "Sign in to your portal" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("type", "email");
  });

  it("flags an invalid email, focuses it, and sends nothing", async () => {
    const user = userEvent.setup();
    render(<PortalSignIn focusHeading={false} onSignedIn={onSignedIn} />);

    await user.type(screen.getByLabelText("Email"), "nope");
    await user.click(screen.getByRole("button", { name: "Send code" }));

    const field = screen.getByLabelText("Email");
    expect(field).toHaveFocus();
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription(
      expect.stringContaining("Enter a valid email address."),
    );
    expect(auth.sendVerificationOtp).not.toHaveBeenCalled();
  });

  it("requests a sign-in code for the lowercased email, then asks for it without saying whether the email has access", async () => {
    const user = userEvent.setup();
    render(<PortalSignIn focusHeading={false} onSignedIn={onSignedIn} />);

    await requestCode(user);

    expect(auth.sendVerificationOtp).toHaveBeenCalledWith({
      email: "ana@acme.com",
      type: "sign-in",
    });
    const code = await screen.findByLabelText("6-digit code");
    expect(code).toHaveFocus();
    expect(code).toHaveAttribute("inputmode", "numeric");
    expect(code).toHaveAttribute("autocomplete", "one-time-code");
    expect(screen.getByRole("status")).toHaveTextContent(
      "If ana@acme.com has access, we sent a code.",
    );
  });

  it("signs in with the code and tells the page", async () => {
    const user = userEvent.setup();
    render(<PortalSignIn focusHeading={false} onSignedIn={onSignedIn} />);
    await requestCode(user);

    await user.type(await screen.findByLabelText("6-digit code"), "123456");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(onSignedIn).toHaveBeenCalled());
    expect(auth.signInEmailOtp).toHaveBeenCalledWith({
      email: "ana@acme.com",
      otp: "123456",
    });
  });

  it("rejects a code that isn't 6 digits without calling the API", async () => {
    const user = userEvent.setup();
    render(<PortalSignIn focusHeading={false} onSignedIn={onSignedIn} />);
    await requestCode(user);

    await user.type(await screen.findByLabelText("6-digit code"), "12ab");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(screen.getByLabelText("6-digit code")).toHaveAccessibleDescription(
      expect.stringContaining("Enter the 6-digit code from the email."),
    );
    expect(auth.signInEmailOtp).not.toHaveBeenCalled();
  });

  it("shows a wrong code as an error linked to the field, and keeps focus there", async () => {
    auth.signInEmailOtp.mockResolvedValue({
      error: { status: 400, code: OTP_INVALID_CODE },
    });
    const user = userEvent.setup();
    render(<PortalSignIn focusHeading={false} onSignedIn={onSignedIn} />);
    await requestCode(user);

    await user.type(await screen.findByLabelText("6-digit code"), "000000");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    const field = await screen.findByLabelText("6-digit code");
    await waitFor(() =>
      expect(field).toHaveAccessibleDescription(
        expect.stringContaining(
          "That code is wrong or expired. Request a new one.",
        ),
      ),
    );
    expect(field).toHaveFocus();
    expect(onSignedIn).not.toHaveBeenCalled();
  });

  it("sends a new code on request after a wrong one", async () => {
    auth.signInEmailOtp.mockResolvedValue({
      error: { status: 400, code: OTP_INVALID_CODE },
    });
    const user = userEvent.setup();
    render(<PortalSignIn focusHeading={false} onSignedIn={onSignedIn} />);
    await requestCode(user);
    await user.type(await screen.findByLabelText("6-digit code"), "000000");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(
      await screen.findByText(
        "That code is wrong or expired. Request a new one.",
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Send a new code" }));

    await waitFor(() =>
      expect(auth.sendVerificationOtp).toHaveBeenCalledTimes(2),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "If ana@acme.com has access, we sent a new code.",
    );
    expect(screen.getByLabelText("6-digit code")).toHaveValue("");
  });

  it("shows the rate limit on the code field when a new code is requested too often", async () => {
    const user = userEvent.setup();
    render(<PortalSignIn focusHeading={false} onSignedIn={onSignedIn} />);
    await requestCode(user);
    await screen.findByLabelText("6-digit code");
    auth.sendVerificationOtp.mockResolvedValue({ error: { status: 429 } });

    await user.click(screen.getByRole("button", { name: "Send a new code" }));

    const field = await screen.findByLabelText("6-digit code");
    await waitFor(() =>
      expect(field).toHaveAccessibleDescription(
        expect.stringContaining("Too many tries. Wait a minute and try again."),
      ),
    );
    expect(field).toHaveFocus();
  });

  it("accepts a code typed with spaces, and has no length cap on the field", async () => {
    const user = userEvent.setup();
    render(<PortalSignIn focusHeading={false} onSignedIn={onSignedIn} />);
    await requestCode(user);

    const field = await screen.findByLabelText("6-digit code");
    expect(field).not.toHaveAttribute("maxlength");
    await user.type(field, "123 456");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() =>
      expect(auth.signInEmailOtp).toHaveBeenCalledWith({
        email: "ana@acme.com",
        otp: "123456",
      }),
    );
  });

  it("describes the code field with the instruction and the status, then the error", async () => {
    const user = userEvent.setup();
    render(<PortalSignIn focusHeading={false} onSignedIn={onSignedIn} />);
    await requestCode(user);

    const field = await screen.findByLabelText("6-digit code");
    expect(field).toHaveAccessibleDescription(
      "Enter the code we emailed you. If ana@acme.com has access, we sent a code. It works for 10 minutes.",
    );

    await user.type(field, "12");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(field).toHaveAccessibleDescription(
      /Enter the 6-digit code from the email\.$/,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter the 6-digit code from the email.",
    );
  });

  it("shows the rate limit as a field error on the email step", async () => {
    auth.sendVerificationOtp.mockResolvedValue({ error: { status: 429 } });
    const user = userEvent.setup();
    render(<PortalSignIn focusHeading={false} onSignedIn={onSignedIn} />);

    await requestCode(user);

    expect(await screen.findByLabelText("Email")).toHaveAccessibleDescription(
      expect.stringContaining("Too many tries. Wait a minute and try again."),
    );
    expect(screen.queryByLabelText("6-digit code")).toBeNull();
  });

  it("goes back to the email step and focuses the field", async () => {
    const user = userEvent.setup();
    render(<PortalSignIn focusHeading={false} onSignedIn={onSignedIn} />);
    await requestCode(user);

    await user.click(
      await screen.findByRole("button", { name: "Use a different email" }),
    );

    await waitFor(() => expect(screen.getByLabelText("Email")).toHaveFocus());
  });

  it("focuses the heading when it replaces the signed-in view", () => {
    render(<PortalSignIn focusHeading onSignedIn={onSignedIn} />);

    expect(
      screen.getByRole("heading", { name: "Sign in to your portal" }),
    ).toHaveFocus();
  });
});
