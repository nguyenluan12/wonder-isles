import { describe, expect, it } from "vitest";
import { PLACEMENT_LENGTH, placementTier } from "./placement";

describe("placementTier", () => {
  it("asks 5 questions", () => {
    expect(PLACEMENT_LENGTH).toBe(5);
  });

  it("moves up one tier when at least 80% are correct", () => {
    expect(placementTier("mam", 4, 5)).toBe("choi");
    expect(placementTier("choi", 5, 5)).toBe("tan");
  });

  it("moves down one tier when fewer than 40% are correct", () => {
    expect(placementTier("tan", 1, 5)).toBe("choi");
    expect(placementTier("choi", 0, 5)).toBe("mam");
  });

  it("keeps the age tier otherwise and never leaves the tier range", () => {
    expect(placementTier("choi", 3, 5)).toBe("choi");
    expect(placementTier("choi", 2, 5)).toBe("choi");
    expect(placementTier("tan", 5, 5)).toBe("tan");
    expect(placementTier("mam", 0, 5)).toBe("mam");
  });

  it("keeps the age tier when nothing was answered", () => {
    expect(placementTier("choi", 0, 0)).toBe("choi");
  });
});
