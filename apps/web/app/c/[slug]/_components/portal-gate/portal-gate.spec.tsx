import { TRPCClientError } from "@trpc/client";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PortalGate from "./portal-gate";

const portalPages = vi.hoisted(() => vi.fn());

vi.mock("~/widgets/trpc/client", () => ({
  useInvalidate: () => vi.fn().mockResolvedValue(undefined),
  trpc: {
    portal: {
      pages: { useQuery: (...args: unknown[]) => portalPages(...args) },
    },
  },
}));
vi.mock("~/widgets/auth/client", () => ({
  authClient: {
    emailOtp: { sendVerificationOtp: vi.fn() },
    signIn: { emailOtp: vi.fn() },
    signOut: vi.fn(),
  },
}));

function trpcFailure(code: string) {
  return new TRPCClientError(code, {
    result: { error: { code: -32001, message: code, data: { code } } },
  } as never);
}

describe("PortalGate", () => {
  beforeEach(() => portalPages.mockReset().mockReturnValue({}));

  it("shows the shared pages once there is a client session", () => {
    portalPages.mockReturnValue({
      data: [
        {
          id: "p1",
          title: "Welcome",
          kind: "onboarding",
          updatedAt: "2026-01-02T00:00:00.000Z",
        },
      ],
    });

    render(<PortalGate slug="acme" focusSignIn={false} />);

    expect(screen.getByRole("link", { name: /Welcome/ })).toBeInTheDocument();
    expect(portalPages).toHaveBeenCalledWith(
      { slug: "acme" },
      expect.objectContaining({ retry: false }),
    );
  });

  it.each(["UNAUTHORIZED", "FORBIDDEN", "NOT_FOUND"])(
    "shows the email form for %s, the same for every reason there is no access",
    (code) => {
      portalPages.mockReturnValue({ error: trpcFailure(code) });

      render(<PortalGate slug="acme" focusSignIn={false} />);

      expect(
        screen.getByRole("heading", { name: "Sign in to your portal" }),
      ).toBeInTheDocument();
    },
  );

  it("moves focus to the sign-in heading when asked, after signing out from a page", () => {
    portalPages.mockReturnValue({ error: trpcFailure("UNAUTHORIZED") });

    render(<PortalGate slug="acme" focusSignIn />);

    expect(
      screen.getByRole("heading", { name: "Sign in to your portal" }),
    ).toHaveFocus();
  });

  it("shows other failures as an alert, not as a sign-in", () => {
    portalPages.mockReturnValue({
      error: trpcFailure("INTERNAL_SERVER_ERROR"),
    });

    render(<PortalGate slug="acme" focusSignIn={false} />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Something went wrong. Try again.",
    );
  });

  it("announces loading", () => {
    render(<PortalGate slug="acme" focusSignIn={false} />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading");
  });
});
