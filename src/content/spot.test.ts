import { describe, expect, it } from "vitest";
import { mulberry32 } from "../lib/random";
import { SPOT_THEMES, spotPictures } from "./spot";

describe("spot-the-difference pictures", () => {
  it("makes two same-size pictures from the theme that differ in exactly n places", () => {
    for (let seed = 0; seed < 200; seed++) {
      const n = (seed % 5) + 1;
      const { left, right } = spotPictures(mulberry32(seed), 4, 3, n, SPOT_THEMES.animals);
      expect(left).toHaveLength(12);
      expect(right).toHaveLength(12);
      expect(left.filter((a, k) => a !== right[k])).toHaveLength(n);
      for (const a of [...left, ...right]) if (a) expect(SPOT_THEMES.animals).toContain(a);
    }
  });

  it("is the same for the same seed", () => {
    expect(spotPictures(mulberry32(7), 3, 3, 2, SPOT_THEMES.toys)).toEqual(spotPictures(mulberry32(7), 3, 3, 2, SPOT_THEMES.toys));
  });
});
