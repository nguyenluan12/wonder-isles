import { describe, expect, it } from "vitest";
import { LETTER_BOX, LETTER_STROKES, TRACE_DIGITS, TRACE_ENGLISH_EXTRA, TRACE_ENGLISH_UPPER, TRACE_LETTERS, TRACE_UPPER, coverage, letterCheckpoints, samplePath } from "./letters";

describe("letter strokes for tracing", () => {
  it("samples a straight line evenly, ends included", () => {
    const pts = samplePath("M0 0 L0 30", 10);
    expect(pts).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 10 },
      { x: 0, y: 20 },
      { x: 0, y: 30 },
    ]);
  });

  it("samples curves through their end points", () => {
    const pts = samplePath("M10 10 C 10 40, 40 40, 40 10", 5);
    expect(pts[0]).toEqual({ x: 10, y: 10 });
    expect(pts.at(-1)).toEqual({ x: 40, y: 10 });
    expect(Math.max(...pts.map((p) => p.y))).toBeCloseTo(32.5, 0);
  });

  it("covers every Vietnamese letter a child learns, each stroke inside the box", () => {
    expect(TRACE_LETTERS).toHaveLength(29);
    for (const letter of TRACE_LETTERS) {
      const strokes = LETTER_STROKES[letter]!;
      expect(strokes.length, letter).toBeGreaterThan(0);
      for (const stroke of letterCheckpoints(letter)) {
        expect(stroke.length, letter).toBeGreaterThanOrEqual(1);
        for (const p of stroke) {
          expect(p.x, letter).toBeGreaterThanOrEqual(0);
          expect(p.x, letter).toBeLessThanOrEqual(LETTER_BOX.width);
          expect(p.y, letter).toBeGreaterThanOrEqual(0);
          expect(p.y, letter).toBeLessThanOrEqual(LETTER_BOX.height);
        }
      }
    }
  });

  it("has the ten digits too, standing from the top line to the bottom line", () => {
    expect(TRACE_DIGITS).toEqual(["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]);
    for (const digit of TRACE_DIGITS) {
      const pts = letterCheckpoints(digit).flat();
      expect(pts.length, digit).toBeGreaterThan(5);
      expect(Math.min(...pts.map((p) => p.y)), digit).toBeLessThanOrEqual(24);
      expect(Math.max(...pts.map((p) => p.y)), digit).toBeGreaterThanOrEqual(106);
      expect(Math.max(...pts.map((p) => p.y)), digit).toBeLessThanOrEqual(112);
    }
    expect(TRACE_LETTERS.some((l) => l in { 0: 1 })).toBe(false);
    expect(Object.keys(LETTER_STROKES)).toHaveLength(76);
  });

  it("adds the four English letters Vietnamese does not use, so all 26 can be traced", () => {
    expect(TRACE_ENGLISH_EXTRA).toEqual(["f", "j", "w", "z"]);
    const english = "abcdefghijklmnopqrstuvwxyz".split("");
    expect(english.filter((l) => !(l in LETTER_STROKES))).toEqual([]);
    for (const l of TRACE_ENGLISH_EXTRA) expect(TRACE_LETTERS, l).not.toContain(l);
  });

  it("has the four English capitals too (F, J, W, Z), so all 26 capitals can be traced, standing on the bottom line", () => {
    expect(TRACE_ENGLISH_UPPER).toEqual(["F", "J", "W", "Z"]);
    const english = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    expect(english.filter((l) => !(l in LETTER_STROKES))).toEqual([]);
    for (const l of TRACE_ENGLISH_UPPER) {
      expect(TRACE_UPPER, l).not.toContain(l);
      const pts = letterCheckpoints(l).flat();
      expect(Math.max(...pts.map((p) => p.y)), l).toBeGreaterThanOrEqual(106);
      expect(Math.min(...pts.map((p) => p.y)), l).toBeLessThanOrEqual(24);
      for (const p of pts) expect(p.x >= 0 && p.x <= LETTER_BOX.width, l).toBe(true);
    }
  });

  it("has the 29 capital letters, each standing on the bottom line, marks above the top line", () => {
    expect(TRACE_UPPER).toEqual(TRACE_LETTERS.map((l) => l.toLocaleUpperCase("vi")));
    for (const l of TRACE_UPPER) {
      const pts = letterCheckpoints(l).flat();
      expect(Math.max(...pts.map((p) => p.y)), l).toBeGreaterThanOrEqual(106);
      expect(Math.max(...pts.map((p) => p.y)), l).toBeLessThanOrEqual(116);
      expect(Math.min(...pts.map((p) => p.y)), l).toBeLessThanOrEqual(24);
    }
  });

  it("counts how much of the letter the finger has passed over", () => {
    const strokes = letterCheckpoints("l");
    const all = strokes.flat();
    expect(coverage(strokes, [])).toBe(0);
    expect(coverage(strokes, all)).toBe(1);
    const half = all.filter((p) => p.y <= 65);
    expect(coverage(strokes, half)).toBeGreaterThan(0.4);
    expect(coverage(strokes, half)).toBeLessThan(0.6);
  });
});
