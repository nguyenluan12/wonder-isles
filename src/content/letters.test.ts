import { describe, expect, it } from "vitest";
import { LETTER_BOX, LETTER_STROKES, TRACE_LETTERS, coverage, letterCheckpoints, samplePath } from "./letters";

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
