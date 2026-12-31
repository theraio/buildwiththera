import { TRPCClientError } from "@trpc/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getSessionUser } from "./get-session-user";

const query = vi.hoisted(() => vi.fn());

vi.mock("~/widgets/trpc", () => ({
  createServerClient: async () => ({ me: { get: { query } } }),
}));

const USER = {
  id: "5f0c7a52-7a40-4a38-9b0e-0a6a7a3c1d11",
  email: "owner@example.com",
  name: "Owner",
};

function createTrpcError(code: string): TRPCClientError<never> {
  return new TRPCClientError(code, {
    result: { error: { code: -32001, message: code, data: { code } } },
  } as never);
}

describe("getSessionUser", () => {
  beforeEach(() => {
    query.mockReset();
  });

  it("returns the user from me.get", async () => {
    query.mockResolvedValue({ user: USER });

    expect(await getSessionUser()).toEqual(USER);
  });

  it.each(["UNAUTHORIZED", "FORBIDDEN"])(
    "returns null when the API says %s",
    async (code) => {
      query.mockRejectedValue(createTrpcError(code));

      expect(await getSessionUser()).toBeNull();
    },
  );

  it("rethrows any other error, so an outage isn't taken for being signed out", async () => {
    query.mockRejectedValue(createTrpcError("INTERNAL_SERVER_ERROR"));

    await expect(getSessionUser()).rejects.toBeInstanceOf(TRPCClientError);
  });
});
