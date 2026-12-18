import { describe, expect, it } from "vitest";
import { dayPart } from "./daypart";

const at = (h: number) => new Date(2026, 11, 18, h, 30);

describe("dayPart", () => {
  it("follows the clock", () => {
    expect(dayPart(at(6))).toBe("morning");
    expect(dayPart(at(13))).toBe("day");
    expect(dayPart(at(18))).toBe("evening");
    expect(dayPart(at(21))).toBe("night");
    expect(dayPart(at(2))).toBe("night");
  });
});
