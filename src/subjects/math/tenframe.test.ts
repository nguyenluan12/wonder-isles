import { describe, expect, it } from "vitest";
import { validateItem } from "../../content/validate";
import { mulberry32 } from "../../lib/random";
import { tenFrameItem } from "./tenframe";
import type { Difficulty, Tier } from "../../content/types";

describe("ten-frame items", () => {
  it("are valid at every tier and level; Chồi makes ten, then bridges past ten on two frames", () => {
    for (const tier of ["mam", "choi"] as Tier[])
      for (let d = 1; d <= 5; d++)
        for (let s = 0; s < 30; s++) {
          const item = tenFrameItem("math.add", tier, d as Difficulty, mulberry32(s * 31 + d));
          expect(validateItem(item).ok, item.id).toBe(true);
          const p = item.payload as { frames: number; given: number; target: number };
          if (tier === "mam") expect(p.target).toBeLessThanOrEqual(10);
          if (tier === "choi" && d <= 2) expect(p.target).toBe(10);
          if (tier === "choi" && d >= 3) expect(p.frames === 2 && p.given < 10 && p.target > 10).toBe(true);
        }
    for (const tier of ["mam", "choi"] as Tier[])
      for (let d = 1; d <= 5; d++)
        for (let s = 0; s < 30; s++) {
          const item = tenFrameItem("math.sub", tier, d as Difficulty, mulberry32(s * 17 + d));
          expect(validateItem(item).ok, item.id).toBe(true);
          const p = item.payload as { given: number; target: number; take?: boolean };
          expect(p.take && p.target < p.given).toBe(true);
          if (tier === "choi" && d >= 3) expect(p.given > 10 && p.target < 10).toBe(true);
        }
  });
});
