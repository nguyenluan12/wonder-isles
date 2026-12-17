import { describe, expect, it } from "vitest";
import { addWithoutCarry, digits, hasBorrow, hasCarry, subtractSmallerFromLarger } from "./arithmetic";

describe("arithmetic helpers", () => {
  it("splits digits least-significant first", () => {
    expect(digits(305)).toEqual([5, 0, 3]);
    expect(digits(0)).toEqual([0]);
  });

  it("detects carries", () => {
    expect(hasCarry(8, 5)).toBe(true);
    expect(hasCarry(12, 5)).toBe(false);
    expect(hasCarry(150, 60)).toBe(true);
  });

  it("detects borrows", () => {
    expect(hasBorrow(42, 17)).toBe(true);
    expect(hasBorrow(45, 12)).toBe(false);
    expect(hasBorrow(100, 1)).toBe(true);
  });

  it("computes the forgot-to-carry answer", () => {
    expect(addWithoutCarry(28, 15)).toBe(33); // 8+5=13→3, 2+1=3
  });

  it("computes the smaller-from-larger answer", () => {
    expect(subtractSmallerFromLarger(42, 17)).toBe(35); // |2-7|=5, |4-1|=3
  });
});
