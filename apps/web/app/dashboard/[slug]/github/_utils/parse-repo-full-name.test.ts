import { describe, expect, it } from "vitest";
import { getRepoFullName } from "./get-repo-full-name";
import { parseRepoFullName } from "./parse-repo-full-name";

describe("parseRepoFullName", () => {
  it("splits owner and name at the slash", () => {
    expect(parseRepoFullName("acme/web")).toEqual({
      owner: "acme",
      name: "web",
    });
  });

  it("keeps dots, dashes and underscores of the name", () => {
    expect(parseRepoFullName("acme-co/my_repo.js")).toEqual({
      owner: "acme-co",
      name: "my_repo.js",
    });
  });

  it("is the inverse of getRepoFullName", () => {
    const repo = { owner: "acme", name: "web" };

    expect(parseRepoFullName(getRepoFullName(repo))).toEqual(repo);
  });
});
