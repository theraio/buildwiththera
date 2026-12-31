import { describe, expect, it } from "vitest";
import { MAX_POSITION } from "./constants.ts";
import { getPositionAt, spreadPositions } from "./utils.ts";

describe("getPositionAt", () => {
  it("starts an empty column at the gap", () => {
    expect(getPositionAt([], 0)).toBe(1000);
  });

  it("goes a gap above the first card and a gap below the last", () => {
    expect(getPositionAt([1000, 2000], 0)).toBe(0);
    expect(getPositionAt([1000, 2000], 2)).toBe(3000);
    expect(getPositionAt([1000, 2000], 99)).toBe(3000);
  });

  it("lands in the middle of its neighbours", () => {
    expect(getPositionAt([1000, 2000], 1)).toBe(1500);
    expect(getPositionAt([1000, 1002], 1)).toBe(1001);
  });

  it("asks for a renumber when no integer fits between the neighbours", () => {
    expect(getPositionAt([1000, 1001], 1)).toBeNull();
    expect(getPositionAt([1000, 1000], 1)).toBeNull();
  });

  it("asks for a renumber instead of leaving the safe range", () => {
    expect(getPositionAt([MAX_POSITION], 1)).toBeNull();
    expect(getPositionAt([-MAX_POSITION], 0)).toBeNull();
  });
});

describe("spreadPositions", () => {
  it("leaves the slot's position free", () => {
    expect(spreadPositions(3, 1)).toEqual({
      positions: [1000, 3000, 4000],
      slot: 2000,
    });
    expect(spreadPositions(2, 0)).toEqual({
      positions: [2000, 3000],
      slot: 1000,
    });
    expect(spreadPositions(2, 9)).toEqual({
      positions: [1000, 2000],
      slot: 3000,
    });
  });
});
