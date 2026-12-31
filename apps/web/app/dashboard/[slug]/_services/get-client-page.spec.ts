import { beforeEach, describe, expect, it, vi } from "vitest";
import { getClientPage } from "./get-client-page";

const mocks = vi.hoisted(() => ({
  getClient: vi.fn(),
  getPage: vi.fn(),
  notFound: vi.fn(() => {
    // Next's `notFound` never returns: it throws.
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({ notFound: mocks.notFound }));
vi.mock("./get-client", () => ({ getClient: mocks.getClient }));
vi.mock("./get-page", () => ({ getPage: mocks.getPage }));

describe("getClientPage", () => {
  beforeEach(() => {
    mocks.notFound.mockClear();
    mocks.getClient.mockResolvedValue({ id: "client-a", name: "Acme" });
  });

  it("returns the page of the client in the URL", async () => {
    mocks.getPage.mockResolvedValue({ id: "p1", clientId: "client-a" });

    await expect(getClientPage("acme", "p1")).resolves.toEqual({
      client: { id: "client-a", name: "Acme" },
      page: { id: "p1", clientId: "client-a" },
    });
    expect(mocks.notFound).not.toHaveBeenCalled();
  });

  it("answers 404 for a page of another client", async () => {
    mocks.getPage.mockResolvedValue({ id: "p1", clientId: "client-b" });

    await expect(getClientPage("acme", "p1")).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
