import { describe, expect, it } from "vitest";
import { directionOf, DIRS, opposite, walkTo } from "./compass";

describe("compass", () => {
  it("finds the direction on a north-up map", () => {
    expect(directionOf([2, 2], [0, 2])).toBe("n");
    expect(directionOf([2, 2], [2, 4])).toBe("e");
    expect(directionOf([2, 2], [3, 2])).toBe("s");
    expect(directionOf([2, 2], [2, 0])).toBe("w");
    expect(directionOf([2, 2], [0, 3])).toBe("ne");
    expect(directionOf([2, 2], [4, 0])).toBe("sw");
    expect(directionOf([2, 2], [2, 2])).toBeNull();
  });

  it("names and opposes directions", () => {
    expect(DIRS.n.vi).toBe("Bắc");
    expect(DIRS.se.vi).toBe("Đông Nam");
    expect(opposite("e")).toBe("w");
    expect(opposite("nw")).toBe("se");
  });

  it("walks step by step and refuses leaving the map", () => {
    expect(walkTo([3, 1], [{ dir: "n", n: 2 }, { dir: "e", n: 1 }], 4, 4)).toEqual([1, 2]);
    expect(walkTo([0, 0], [{ dir: "n", n: 1 }], 4, 4)).toBeNull();
  });
});
