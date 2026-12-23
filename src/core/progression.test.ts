import { describe, expect, it } from "vitest";
import type { Region } from "../content/types";
import { isNodeUnlocked, isRegionConquered, isRegionUnlocked, mergeNodeResult, totalStars } from "./progression";

const region: Region = {
  id: "r",
  islandId: "i",
  name: "Vùng",
  skills: ["s"],
  nodes: [
    { id: "r.lesson", kind: "lesson", title: "Khám phá" },
    { id: "r.practice-1", kind: "practice", title: "Luyện tập 1" },
    { id: "r.challenge", kind: "challenge", title: "Hộ Vệ" },
  ],
};

describe("isNodeUnlocked", () => {
  it("always unlocks the first node", () => {
    expect(isNodeUnlocked(region, "r.lesson", {})).toBe(true);
  });

  it("unlocks a node only when the previous one is completed", () => {
    expect(isNodeUnlocked(region, "r.practice-1", {})).toBe(false);
    expect(isNodeUnlocked(region, "r.practice-1", { "r.lesson": { completed: true, stars: 0 } })).toBe(true);
  });

  it("returns false for unknown nodes", () => {
    expect(isNodeUnlocked(region, "nope", {})).toBe(false);
  });
});

describe("isRegionConquered", () => {
  it("is true once the last node is completed", () => {
    expect(isRegionConquered(region, {})).toBe(false);
    expect(isRegionConquered(region, { "r.challenge": { completed: true, stars: 1 } })).toBe(true);
  });
});

describe("mergeNodeResult", () => {
  it("keeps the best stars", () => {
    expect(mergeNodeResult({ completed: true, stars: 3 }, 1)).toEqual({ completed: true, stars: 3 });
    expect(mergeNodeResult(undefined, 2)).toEqual({ completed: true, stars: 2 });
  });
});

describe("totalStars", () => {
  it("sums stars across nodes", () => {
    expect(
      totalStars({ a: { completed: true, stars: 3 }, b: { completed: true, stars: 2 } }),
    ).toBe(5);
  });
});

describe("isRegionUnlocked", () => {
  const second: Region = { ...region, id: "r2", nodes: [{ id: "r2.lesson", kind: "lesson", title: "Khám phá" }] };

  it("always unlocks the first region and unlocks the next once the previous is conquered", () => {
    expect(isRegionUnlocked([region, second], "r", {})).toBe(true);
    expect(isRegionUnlocked([region, second], "r2", {})).toBe(false);
    expect(isRegionUnlocked([region, second], "r2", { "r.challenge": { completed: true, stars: 1 } })).toBe(true);
  });

  it("returns false for regions not in the list", () => {
    expect(isRegionUnlocked([region], "r2", {})).toBe(false);
  });

  it("never locks a region the child has already played in, even when a new region is added before it", () => {
    const added: Region = { ...region, id: "new", nodes: [{ id: "new.lesson", kind: "lesson", title: "Khám phá" }] };
    const nodes = { "r.challenge": { completed: true, stars: 2 as const }, "r2.lesson": { completed: true, stars: 3 as const } };
    expect(isRegionUnlocked([region, added, second], "new", nodes)).toBe(true);
    expect(isRegionUnlocked([region, added, second], "r2", nodes)).toBe(true);
    expect(isRegionUnlocked([region, added, second], "r2", { "r.challenge": { completed: true, stars: 2 } })).toBe(false);
  });
});
