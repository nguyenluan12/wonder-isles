import { describe, expect, it } from "vitest";
import { hashString, mulberry32, pick, randInt, shuffle } from "./random";

describe("mulberry32", () => {
  it("is deterministic for the same seed", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("produces different sequences for different seeds", () => {
    expect(mulberry32(1)()).not.toEqual(mulberry32(2)());
  });

  it("returns values in [0, 1)", () => {
    const rng = mulberry32(7);
    for (let i = 0; i < 1000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe("randInt", () => {
  it("stays within inclusive bounds and hits both ends", () => {
    const rng = mulberry32(3);
    const seen = new Set<number>();
    for (let i = 0; i < 1000; i++) {
      const v = randInt(rng, 3, 5);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(5);
      seen.add(v);
    }
    expect([...seen].sort()).toEqual([3, 4, 5]);
  });
});

describe("pick", () => {
  it("returns an element of the array", () => {
    const rng = mulberry32(9);
    for (let i = 0; i < 50; i++) expect(["a", "b", "c"]).toContain(pick(rng, ["a", "b", "c"]));
  });
});

describe("shuffle", () => {
  it("keeps all elements and does not mutate the input", () => {
    const input = [1, 2, 3, 4, 5];
    const out = shuffle(mulberry32(5), input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("hashString", () => {
  it("is stable and distinguishes strings", () => {
    expect(hashString("abc")).toBe(hashString("abc"));
    expect(hashString("abc")).not.toBe(hashString("abd"));
  });
});
