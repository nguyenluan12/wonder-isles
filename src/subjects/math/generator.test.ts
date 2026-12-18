import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { validateItem } from "../../content/validate";
import type {
  Difficulty,
  MemoryFlipPayload,
  MultipleChoicePayload,
  NumberInputPayload,
  Tier,
} from "../../content/types";
import { mulberry32 } from "../../lib/random";
import { hasBorrow, hasCarry } from "./arithmetic";
import { generateMath, generateProblem, MATH_SKILL_OPS, PROBLEM_SPECS, problemToItem } from "./generator";

const tierArb = fc.constantFrom<Tier>("mam", "choi", "tan");
const diffArb = fc.constantFrom<Difficulty>(1, 2, 3, 4, 5);
const skillArb = fc.constantFrom("math.add", "math.sub");

describe("generateProblem", () => {
  it("respects range, operand and carry/borrow constraints", () => {
    fc.assert(
      fc.property(tierArb, diffArb, skillArb, fc.integer(), (tier, difficulty, skillId, seed) => {
        const spec = PROBLEM_SPECS[tier][difficulty];
        const op = MATH_SKILL_OPS[skillId];
        const p = generateProblem(op, spec, mulberry32(seed));
        expect(p.a).toBeGreaterThanOrEqual(spec.minOperand);
        expect(p.b).toBeGreaterThanOrEqual(spec.minOperand);
        expect(p.answer).toBeGreaterThanOrEqual(0);
        if (op === "+") {
          expect(p.answer).toBe(p.a + p.b);
          expect(p.answer).toBeLessThanOrEqual(spec.max);
          if (spec.carry === "required") expect(hasCarry(p.a, p.b)).toBe(true);
          if (spec.carry === "none") expect(hasCarry(p.a, p.b)).toBe(false);
        } else {
          expect(p.answer).toBe(p.a - p.b);
          expect(p.a).toBeLessThanOrEqual(spec.max);
          expect(p.b).toBeLessThan(p.a);
          if (spec.carry === "required") expect(hasBorrow(p.a, p.b)).toBe(true);
          if (spec.carry === "none") expect(hasBorrow(p.a, p.b)).toBe(false);
        }
      }),
    );
  });
});

describe("generateMath", () => {
  it("produces valid items whose answer matches the problem", () => {
    fc.assert(
      fc.property(tierArb, diffArb, skillArb, fc.integer(), (tier, difficulty, skillId, seed) => {
        const [item] = generateMath({ skillId, tier, difficulty, count: 1, seed });
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
        expect(item.tier).toBe(tier);
        expect(item.skillId).toBe(skillId);
        expect(item.difficulty).toBe(difficulty);
      }),
    );
  });

  it("uses picture multiple-choice for Mầm and number input otherwise", () => {
    const [mam] = generateMath({ skillId: "math.add", tier: "mam", difficulty: 1, count: 1, seed: 1 });
    expect(mam.minigame).toBe("multiple-choice");
    const mc = mam.payload as MultipleChoicePayload;
    expect(mc.visuals?.length).toBeGreaterThan(0);
    for (const c of mc.choices) expect(c.asset).toBeDefined();

    const [choi] = generateMath({ skillId: "math.sub", tier: "choi", difficulty: 3, count: 1, seed: 1 });
    expect(choi.minigame).toBe("number-input");
  });

  it("the correct Mầm choice shows the answer", () => {
    fc.assert(
      fc.property(diffArb, skillArb, fc.integer(), (difficulty, skillId, seed) => {
        const rng = mulberry32(seed);
        const p = generateProblem(MATH_SKILL_OPS[skillId], PROBLEM_SPECS.mam[difficulty], rng);
        const item = problemToItem(skillId, "mam", difficulty, p, rng);
        const mc = item.payload as MultipleChoicePayload;
        const correct = mc.choices.find((c) => c.id === mc.answerId)!;
        expect(correct.text).toBe(String(p.answer));
        expect(correct.count).toBe(p.answer);
      }),
    );
  });

  it("never tags the correct answer as an error", () => {
    fc.assert(
      fc.property(fc.constantFrom<Tier>("choi", "tan"), diffArb, skillArb, fc.integer(), (tier, difficulty, skillId, seed) => {
        const [item] = generateMath({ skillId, tier, difficulty, count: 1, seed });
        const payload = item.payload as NumberInputPayload;
        for (const t of payload.errorTags ?? []) expect(t.value).not.toBe(payload.answer);
      }),
    );
  });

  it("tags the forgot-carry mistake", () => {
    const [item] = generateMath({ skillId: "math.add", tier: "choi", difficulty: 2, count: 1, seed: 3 });
    const payload = item.payload as NumberInputPayload;
    expect(payload.errorTags?.map((t) => t.tag)).toContain("add.forgot-carry");
  });

  it("writes word problems at Tán difficulty 4–5", () => {
    const [item] = generateMath({ skillId: "math.add", tier: "tan", difficulty: 4, count: 1, seed: 1 });
    expect((item.payload as NumberInputPayload).expression).toBeUndefined();
    expect(item.prompt.length).toBeGreaterThan(30);
  });

  it("is deterministic per seed and returns `count` items", () => {
    const req = { skillId: "math.add", tier: "choi" as const, difficulty: 3 as const, count: 4, seed: 99 };
    expect(generateMath(req)).toEqual(generateMath(req));
    expect(generateMath(req)).toHaveLength(4);
  });

  it("sometimes turns an easy Chồi round into a memory match of sums and results", () => {
    const items = Array.from({ length: 60 }, (_, seed) => generateMath({ skillId: "math.add", tier: "choi", difficulty: 1, count: 1, seed })[0]!);
    const memory = items.filter((i) => i.minigame === "memory-flip");
    expect(memory.length).toBeGreaterThan(4);
    expect(memory.length).toBeLessThan(25);
    for (const item of memory) {
      expect(validateItem(item).ok).toBe(true);
      const { pairs } = item.payload as MemoryFlipPayload;
      expect(pairs.length).toBeGreaterThanOrEqual(3);
      const results = pairs.map((p) => p.right.text);
      expect(new Set(results).size).toBe(results.length);
      for (const p of pairs) {
        const [a, b] = p.left.text!.split(" + ").map(Number);
        expect(String(a! + b!)).toBe(p.right.text);
        expect(a! + b!).toBeLessThanOrEqual(20);
      }
    }
  });

  it("sometimes turns Mầm addition into a counting memory match: a numeral and a group of that many pictures, read aloud", () => {
    const items = Array.from({ length: 60 }, (_, seed) => generateMath({ skillId: "math.add", tier: "mam", difficulty: 2, count: 1, seed })[0]!);
    const memory = items.filter((i) => i.minigame === "memory-flip");
    expect(memory.length).toBeGreaterThan(4);
    for (const item of memory) {
      expect(validateItem(item).ok).toBe(true);
      const payload = item.payload as MemoryFlipPayload;
      expect(payload.lang).toBe("vi-VN");
      const numbers = payload.pairs.map((p) => Number(p.left.text));
      expect(new Set(numbers).size).toBe(numbers.length);
      for (const p of payload.pairs) {
        expect(p.right.count).toBe(Number(p.left.text));
        expect(p.right.asset).toBeDefined();
        expect(p.say).toMatch(/^(một|hai|ba|bốn|năm|sáu|bảy)$/);
      }
    }
  });

  it("keeps harder rounds, Mầm and Tán as before", () => {
    for (let seed = 0; seed < 40; seed++) {
      for (const [tier, difficulty] of [["mam", 4], ["choi", 3], ["tan", 1]] as const) {
        expect(generateMath({ skillId: "math.sub", tier, difficulty, count: 1, seed })[0]!.minigame).not.toBe("memory-flip");
      }
    }
  });

  it("throws for unknown skills", () => {
    expect(() => generateMath({ skillId: "math.pow", tier: "tan", difficulty: 1, count: 1, seed: 1 })).toThrow();
  });
});
