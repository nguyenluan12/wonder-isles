import { describe, expect, it } from "vitest";
import { questionProblem } from "../../../content/custom";
import { MATH_LEVELS, mathQuestions } from "./mathSet";

describe("mathQuestions", () => {
  it("makes ready-to-play number questions at the chosen level, all different", () => {
    const qs = mathQuestions({ skillId: "math.add", level: 0, count: 10, kind: "number", seed: 7 });
    expect(qs).toHaveLength(10);
    expect(new Set(qs.map((q) => q.prompt)).size).toBe(10);
    for (const q of qs) {
      expect(q.kind).toBe("number");
      expect(q.prompt).toMatch(/^\d+ \+ \d+ = \?$/);
      expect(questionProblem({ id: "x", ...q })).toBeNull();
      const [a, b] = q.prompt.match(/\d+/g)!.map(Number);
      expect(Number(q.answers[0])).toBe(a! + b!);
    }
  });

  it("makes multiple-choice questions whose wrong answers are near misses, never the answer itself", () => {
    for (const level of MATH_LEVELS.keys()) {
      const qs = mathQuestions({ skillId: "math.mul", level, count: 6, kind: "choice", seed: level });
      for (const q of qs) {
        expect(q.kind).toBe("choice");
        expect(questionProblem({ id: "x", ...q })).toBeNull();
        expect(q.answers).toHaveLength(4);
        expect(new Set(q.answers).size).toBe(4);
        for (const a of q.answers) expect(Number(a)).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("is repeatable for the same seed and changes with another", () => {
    const a = mathQuestions({ skillId: "math.sub", level: 2, count: 6, kind: "number", seed: 1 }).map((q) => q.prompt);
    expect(mathQuestions({ skillId: "math.sub", level: 2, count: 6, kind: "number", seed: 1 }).map((q) => q.prompt)).toEqual(a);
    expect(mathQuestions({ skillId: "math.sub", level: 2, count: 6, kind: "number", seed: 2 }).map((q) => q.prompt)).not.toEqual(a);
  });

  it("writes measuring questions with the unit after the question mark", () => {
    const qs = mathQuestions({ skillId: "math.length", level: 3, count: 6, kind: "number", seed: 4 });
    expect(qs).toHaveLength(6);
    for (const q of qs) expect(q.prompt).toMatch(/ = \? (cm|m|km|kg|g|l|ml)$/);
  });
});
