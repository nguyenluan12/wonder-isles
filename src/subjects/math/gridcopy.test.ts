import { describe, expect, it } from "vitest";
import { validateItem } from "../../content/validate";
import { mulberry32 } from "../../lib/random";
import { gridCopyItem } from "./gridcopy";
import type { Difficulty, Tier } from "../../content/types";

describe("grid-copy items", () => {
  it("are valid; Mầm/Chồi copy a picture, Tán draws the mirror half", () => {
    for (const tier of ["mam", "choi", "tan"] as Tier[])
      for (let d = 1; d <= 5; d++)
        for (let s = 0; s < 30; s++) {
          const item = gridCopyItem(tier === "tan" ? "math.geometry" : "math.shapes", tier, d as Difficulty, mulberry32(s * 13 + d));
          expect(validateItem(item).ok, item.id).toBe(true);
          const p = item.payload as { mirror?: boolean; cols: number };
          expect(!!p.mirror).toBe(tier === "tan");
          if (tier === "mam") expect(p.cols).toBe(3);
        }
  });
});
