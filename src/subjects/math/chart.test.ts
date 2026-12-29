import { describe, expect, it } from "vitest";
import { validateItem } from "../../content/validate";
import { mulberry32 } from "../../lib/random";
import { chartFindItem, chartSkipItem } from "./chart";
import { generateMath } from "./generator";

describe("hundred chart questions", () => {
  it("find questions are valid, put the number among the gaps, and are tricky (a gap above/below or beside)", () => {
    for (const tier of ["choi", "tan"] as const)
      for (let d = 1; d <= 5; d++)
        for (let seed = 0; seed < 30; seed++) {
          const item = chartFindItem("math.compare", tier, d as 1, mulberry32(seed * 7 + d));
          expect(validateItem(item).ok, JSON.stringify(item.payload)).toBe(true);
          const p = item.payload as { from: number; rows: number; find: { target: number; blanks: number[] } };
          expect(item.prompt).toContain(String(p.find.target));
          expect(p.find.blanks.some((b) => b !== p.find.target && (Math.abs(b - p.find.target) === 10 || Math.abs(b - p.find.target) === 1))).toBe(true);
        }
  });

  it("skip questions colour 4–10 numbers", () => {
    for (const tier of ["choi", "tan"] as const)
      for (let d = 1; d <= 5; d++)
        for (let seed = 0; seed < 30; seed++) {
          const item = chartSkipItem("math.mul", tier, d as 1, mulberry32(seed * 11 + d));
          expect(validateItem(item).ok, JSON.stringify(item.payload)).toBe(true);
          const p = item.payload as { from: number; rows: number; skip: { start: number; step: number } };
          const n = Math.floor((p.from + p.rows * 10 - 1 - p.skip.start) / p.skip.step) + 1;
          expect(n).toBeGreaterThanOrEqual(4);
          expect(n).toBeLessThanOrEqual(10);
        }
  });

  it("shows up now and then when one question is asked for (Chồi/Tán So sánh số, Nhân)", () => {
    const kinds = (skillId: string, tier: "choi" | "tan") =>
      new Set(Array.from({ length: 200 }, (_, seed) => generateMath({ skillId, tier, difficulty: 3, count: 1, seed })[0]!.minigame));
    expect(kinds("math.compare", "choi").has("hundred-chart")).toBe(true);
    expect(kinds("math.mul", "choi").has("hundred-chart")).toBe(true);
    expect(kinds("math.mul", "tan").has("hundred-chart")).toBe(true);
    // Phiếu in xin nhiều câu: không có bảng số.
    expect(generateMath({ skillId: "math.compare", tier: "choi", difficulty: 3, count: 12, seed: 1 }).some((i) => i.minigame === "hundred-chart")).toBe(false);
  });
});
