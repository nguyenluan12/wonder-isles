import { describe, expect, it } from "vitest";
import { emptyProgress } from "../../platform/storage/model";
import { mathSubject as math } from "../../subjects/math";
import { worksheetProblems, worksheetSkills } from "./worksheet";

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

  it("prints measuring problems with the unit after the blank (3 m = ___ cm)", () => {
    const problems = worksheetProblems("math.length", "tan", 2, 3);
    expect(problems.length).toBeGreaterThanOrEqual(8);
    for (const p of problems) {
      expect(p.question, p.question).toMatch(/=$/);
      expect(p.question, p.question).not.toContain("?");
      expect(["cm", "m", "kg", "g", "l", "ml", "km"]).toContain(p.unit);
      const conv = /^(\d) (m|km|kg|l) =$/.exec(p.question);
      if (conv) expect(p.answer).toBe(Number(conv[1]) * (conv[2] === "m" ? 100 : 1000));
    }
    expect(worksheetProblems("math.add", "choi", 2, 7).every((p) => p.unit === undefined)).toBe(true);
  });

  it("offers measuring sheets only from Chồi up — Mầm compares by pictures, not units", () => {
    const ids = (tier: "mam" | "choi" | "tan") => worksheetSkills(math.skills, tier, emptyProgress("p")).skills.map((k) => k.id);
    expect(ids("mam")).not.toContain("math.length");
    expect(ids("choi")).toContain("math.length");
    expect(ids("mam")).toContain("math.add");
  });
});
