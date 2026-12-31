import { describe, expect, it } from "vitest";
import type { PageTreeItem } from "../_types/page-tree";
import { buildPageTree, getAncestorIds } from "./build-page-tree";

function item(
  id: string,
  position: number,
  parentId: string | null = null,
): PageTreeItem {
  return {
    id,
    clientId: "client",
    parentId,
    kind: "custom",
    title: id,
    icon: null,
    position,
    shared: false,
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("buildPageTree", () => {
  it("nests pages under their parent", () => {
    const tree = buildPageTree([item("a", 0), item("b", 0, "a")]);

    expect(tree.map((node) => node.id)).toEqual(["a"]);
    expect(tree[0].children.map((node) => node.id)).toEqual(["b"]);
  });

  it("orders every level by position, whatever the input order", () => {
    const tree = buildPageTree([
      item("c", 2),
      item("a", 0),
      item("b", 1),
      item("a2", 1, "a"),
      item("a1", 0, "a"),
    ]);

    expect(tree.map((node) => node.id)).toEqual(["a", "b", "c"]);
    expect(tree[0].children.map((node) => node.id)).toEqual(["a1", "a2"]);
  });

  it("keeps a page whose parent is missing at the top level", () => {
    expect(buildPageTree([item("a", 0, "gone")]).map((n) => n.id)).toEqual([
      "a",
    ]);
  });

  it("returns an empty tree for no pages", () => {
    expect(buildPageTree([])).toEqual([]);
  });
});

describe("getAncestorIds", () => {
  const items = [item("a", 0), item("b", 0, "a"), item("c", 0, "b")];

  it("lists every page above the given one", () => {
    expect(getAncestorIds(items, "c")).toEqual(["b", "a"]);
  });

  it("is empty for a top-level or unknown page", () => {
    expect(getAncestorIds(items, "a")).toEqual([]);
    expect(getAncestorIds(items, undefined)).toEqual([]);
  });
});
