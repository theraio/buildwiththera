import { describe, expect, it } from "vitest";
import { GITHUB_ERRORS } from "./constants.ts";
import { linkRepoInputSchema } from "./schemas.ts";

const CLIENT_ID = crypto.randomUUID();

function link(owner: string, name: string) {
  return linkRepoInputSchema.safeParse({ clientId: CLIENT_ID, owner, name });
}

function messages(result: { error?: { issues: { message: string }[] } }) {
  return result.error?.issues.map((issue) => issue.message);
}

describe("link repo input", () => {
  it("accepts GitHub logins and repository names", () => {
    expect(link("thera-co", "web.app_v2").success).toBe(true);
    expect(link("a", ".github").success).toBe(true);
  });

  it("rejects an owner or name that could change the API path", () => {
    expect(messages(link("a/b", "web"))).toEqual([GITHUB_ERRORS.ownerInvalid]);
    expect(messages(link("-bad", "web"))).toEqual([GITHUB_ERRORS.ownerInvalid]);
    expect(messages(link("acme", "web/../x"))).toEqual([
      GITHUB_ERRORS.nameInvalid,
    ]);
    expect(messages(link("acme", ".."))).toEqual([GITHUB_ERRORS.nameInvalid]);
    expect(link("acme", "a".repeat(101)).success).toBe(false);
  });
});
