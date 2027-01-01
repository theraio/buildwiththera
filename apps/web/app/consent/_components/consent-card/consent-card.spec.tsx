import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ConsentCard from "./consent-card";

const fetchMock = vi.hoisted(() => vi.fn());

vi.mock("~/widgets/auth/client", () => ({
  authClient: { $fetch: fetchMock },
}));

const QUERY = "client_id=abc&exp=9&sig=xyz&ba_param=client_id&ba_param=exp";

function renderCard() {
  return render(
    <ConsentCard clientName="Claude" scopes={["openid", "custom:read"]} />,
  );
}

describe("ConsentCard", () => {
  beforeEach(() => {
    fetchMock.mockReset().mockResolvedValue({ data: {}, error: null });
    window.history.pushState({}, "", `/consent?${QUERY}`);
  });

  afterEach(() => {
    window.history.pushState({}, "", "/");
  });

  it("names the connector and what it asks for", () => {
    renderCard();

    expect(screen.getByText("Claude")).toBeInTheDocument();
    expect(screen.getByText("Confirm who you are")).toBeInTheDocument();
    expect(screen.getByText("custom:read")).toBeInTheDocument();
  });

  it.each([
    ["Allow", true],
    ["Deny", false],
  ])("%s sends the decision with the signed query", async (name, accept) => {
    renderCard();

    await userEvent.setup().click(screen.getByRole("button", { name }));

    expect(fetchMock).toHaveBeenCalledWith("/oauth2/consent", {
      method: "POST",
      body: { accept, oauth_query: QUERY },
    });
  });

  it("refuses a non-owner and hides the buttons", async () => {
    fetchMock.mockResolvedValue({ data: null, error: { status: 403 } });
    renderCard();

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Allow" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Only the Thera owner can approve this connection.",
    );
    expect(screen.queryByRole("button", { name: "Allow" })).toBeNull();
  });

  it("lets the owner try again after another failure", async () => {
    fetchMock.mockResolvedValue({ data: null, error: { status: 500 } });
    renderCard();

    await userEvent.setup().click(screen.getByRole("button", { name: "Deny" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Something went wrong",
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Allow" })).toBeEnabled(),
    );
  });
});
