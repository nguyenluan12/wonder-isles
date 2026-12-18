import { describe, expect, it } from "vitest";
import { worksheetProblems } from "./worksheet";

describe("printable worksheet", () => {
  it("makes distinct written problems with answers at the child's level", () => {
    const problems = worksheetProblems("math.add", "choi", 2, 7);
    expect(problems).toHaveLength(12);
    expect(new Set(problems.map((p) => p.question)).size).toBe(12);
    for (const p of problems) {
      expect(p.question).toMatch(/^\d+ \+ \d+ =$/);
      const [a, b] = p.question.split(/ \+ | =/).map(Number);
      expect(a! + b!).toBe(p.answer);
    }
  });

  it("works for multiplication and division, and is the same for the same seed", () => {
    const mul = worksheetProblems("math.mul", "tan", 3, 1);
    expect(mul.every((p) => / × /.test(p.question))).toBe(true);
    expect(worksheetProblems("math.div", "choi", 1, 5)).toEqual(worksheetProblems("math.div", "choi", 1, 5));
  });
});
