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
import { DOTS_MAX, dotsItem, generateMath, generateProblem, MATH_SKILL_OPS, PROBLEM_SPECS, problemToItem, skipDotsItem } from "./generator";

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
    // count 2: chỉ phép tính thường (không lật thẻ, không nối số).
    const [mam] = generateMath({ skillId: "math.add", tier: "mam", difficulty: 1, count: 2, seed: 1 });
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

describe("connect-the-dots", () => {
  const labels = (item: { payload: unknown }) => {
    const p = item.payload as { points: unknown[]; start?: number; step?: number };
    return p.points.map((_, i) => (p.start ?? 1) + i * (p.step ?? 1));
  };

  it("gives Mầm counting pictures that grow with difficulty", () => {
    for (const d of [1, 2, 3] as const) {
      for (let seed = 0; seed < 30; seed++) {
        const item = dotsItem("math.add", d, mulberry32(seed));
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
        const ls = labels(item);
        expect(ls[0]).toBe(1);
        expect(ls.length).toBeLessThanOrEqual(DOTS_MAX[d]);
      }
    }
  });

  it("gives Chồi skip-counting by 2, 5 or 10 for multiplication", () => {
    const steps = new Set<number>();
    for (const d of [1, 2, 3, 4, 5] as const) {
      const item = skipDotsItem("math.mul", d, mulberry32(d));
      const r = validateItem(item);
      expect(r.ok, r.ok ? "" : r.error).toBe(true);
      const ls = labels(item);
      steps.add(ls[1]! - ls[0]!);
      expect(ls[0]).toBe(ls[1]! - ls[0]!);
    }
    expect([...steps].every((s) => [2, 5, 10].includes(s))).toBe(true);
  });

  it("shows up now and then in single-question requests only (never on printed worksheets)", () => {
    const kinds = (req: Omit<Parameters<typeof generateMath>[0], "seed">, n = 300) =>
      Array.from({ length: n }, (_, seed) => generateMath({ ...req, seed })[0]!.minigame);
    const mam = kinds({ skillId: "math.add", tier: "mam", difficulty: 2, count: 1 });
    expect(mam.filter((k) => k === "connect-dots").length).toBeGreaterThan(15);
    const mul = kinds({ skillId: "math.mul", tier: "choi", difficulty: 2, count: 1 });
    expect(mul.filter((k) => k === "connect-dots").length).toBeGreaterThan(15);
    expect(kinds({ skillId: "math.add", tier: "mam", difficulty: 2, count: 2 })).not.toContain("connect-dots");
    expect(kinds({ skillId: "math.add", tier: "tan", difficulty: 2, count: 1 })).not.toContain("connect-dots");
  });
});

describe("tap to count (Mầm)", () => {
  const items = (difficulty: Difficulty, n = 400) =>
    Array.from({ length: n }, (_, seed) => generateMath({ skillId: "math.add", tier: "mam", difficulty, count: 1, seed })[0]!).filter((i) => i.minigame === "tap-count");

  it("asks a Mầm child to tap and count now and then: one group at first, two groups to add later, never past 10", () => {
    for (const d of [1, 2, 3, 4, 5] as const) {
      const got = items(d);
      expect(got.length, `d${d}`).toBeGreaterThan(40);
      for (const item of got) {
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
        const p = item.payload as { groups: { count: number }[]; choices: number[] };
        const total = p.groups.reduce((s, g) => s + g.count, 0);
        expect(total).toBeLessThanOrEqual(d === 1 ? 5 : d === 2 ? 7 : 10);
        expect(p.groups).toHaveLength(d === 1 ? 1 : 2);
        expect(item.prompt).not.toMatch(/\d/);
        expect(item.hints[2]).toContain(String(total));
      }
    }
  });

  it("stays out of printed worksheets and other tiers", () => {
    const kinds = (req: Omit<Parameters<typeof generateMath>[0], "seed">) => Array.from({ length: 200 }, (_, seed) => generateMath({ ...req, seed })[0]!.minigame);
    expect(kinds({ skillId: "math.add", tier: "mam", difficulty: 2, count: 2 })).not.toContain("tap-count");
    expect(kinds({ skillId: "math.add", tier: "choi", difficulty: 2, count: 1 })).not.toContain("tap-count");
    expect(kinds({ skillId: "math.sub", tier: "mam", difficulty: 2, count: 1 })).not.toContain("tap-count");
  });
});

describe("trace a digit (Mầm)", () => {
  const items = (difficulty: Difficulty, n = 400) =>
    Array.from({ length: n }, (_, seed) => generateMath({ skillId: "math.compare", tier: "mam", difficulty, count: 1, seed })[0]!).filter((i) => i.minigame === "trace-letter");

  it("now and then shows a few things and asks a Mầm child to trace how many there are", () => {
    for (const d of [1, 3, 5] as const) {
      const got = items(d);
      expect(got.length, `d${d}`).toBeGreaterThan(40);
      for (const item of got) {
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
        const p = item.payload as { letter: string; visuals?: { count: number }[] };
        const n = Number(p.letter);
        expect(n).toBeLessThanOrEqual(d === 1 ? 5 : 9);
        expect(p.visuals?.[0]?.count ?? 0).toBe(n);
        expect(item.prompt).toContain(`số ${n}`);
      }
    }
    expect(new Set(items(5).map((i) => (i.payload as { letter: string }).letter)).size).toBeGreaterThanOrEqual(8);
  });

  it("stays out of printed worksheets and other tiers", () => {
    const kinds = (req: Omit<Parameters<typeof generateMath>[0], "seed">) => Array.from({ length: 200 }, (_, seed) => generateMath({ ...req, seed })[0]!.minigame);
    expect(kinds({ skillId: "math.compare", tier: "mam", difficulty: 2, count: 2 })).not.toContain("trace-letter");
    expect(kinds({ skillId: "math.compare", tier: "choi", difficulty: 2, count: 1 })).not.toContain("trace-letter");
  });
});


describe("number line (Chồi, Tán)", () => {
  const items = (tier: "choi" | "tan", difficulty: Difficulty, n = 400) =>
    Array.from({ length: n }, (_, seed) => generateMath({ skillId: "math.compare", tier, difficulty, count: 1, seed })[0]!).filter((i) => i.minigame === "number-line");

  it("now and then asks where a number sits on a number line, the number itself never labelled", () => {
    for (const tier of ["choi", "tan"] as const) {
      for (const d of [1, 3, 5] as const) {
        const got = items(tier, d);
        expect(got.length, `${tier} d${d}`).toBeGreaterThan(40);
        for (const item of got) {
          const r = validateItem(item);
          expect(r.ok, r.ok ? "" : r.error).toBe(true);
          const p = item.payload as { min: number; max: number; step: number; labelEvery: number; target: number };
          expect(p.target % p.labelEvery).not.toBe(0);
          expect(item.prompt).toContain(String(p.target));
          if (tier === "choi") expect(p.max).toBeLessThanOrEqual(100);
        }
      }
    }
  });

  it("stays out of printed worksheets and Mầm", () => {
    const kinds = (req: Omit<Parameters<typeof generateMath>[0], "seed">) => Array.from({ length: 200 }, (_, seed) => generateMath({ ...req, seed })[0]!.minigame);
    expect(kinds({ skillId: "math.compare", tier: "choi", difficulty: 2, count: 2 })).not.toContain("number-line");
    expect(kinds({ skillId: "math.compare", tier: "mam", difficulty: 2, count: 1 })).not.toContain("number-line");
  });
});

describe("shade a fraction (Tán)", () => {
  const items = (difficulty: Difficulty, n = 400) =>
    Array.from({ length: n }, (_, seed) => generateMath({ skillId: "math.fraction", tier: "tan", difficulty, count: 1, seed })[0]!).filter((i) => i.minigame === "fraction-shade");

  it("now and then asks to shade a share of a cake or a strip, with equal shares at the top levels", () => {
    for (const d of [1, 2, 3, 4, 5] as const) {
      const got = items(d);
      expect(got.length, `d${d}`).toBeGreaterThan(50);
      for (const item of got) {
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
        const p = item.payload as { parts: number; num: number; den: number };
        expect(item.prompt).toContain(`${p.num}/${p.den}`);
        if (d === 1) expect(p.num).toBe(1);
        if (d <= 3) expect(p.parts).toBe(p.den);
      }
    }
    expect(items(5).some((i) => (i.payload as { parts: number; den: number }).parts > (i.payload as { den: number }).den)).toBe(true);
  });

  it("stays out of lists of several questions", () => {
    const kinds = Array.from({ length: 200 }, (_, seed) => generateMath({ skillId: "math.fraction", tier: "tan", difficulty: 3, count: 2, seed })[0]!.minigame);
    expect(kinds).not.toContain("fraction-shade");
  });
});

describe("pick every sum that makes the number (Chồi, Tán)", () => {
  type Card = { text: string; ok: boolean };
  const items = (skillId: string, tier: Tier, difficulty: Difficulty, n = 400) =>
    Array.from({ length: n }, (_, seed) => generateMath({ skillId, tier, difficulty, count: 1, seed })[0]!).filter((i) => i.minigame === "pick-all");
  const value = (text: string) => {
    const [a, op, b] = text.split(" ");
    return op === "+" ? Number(a) + Number(b) : Number(a) * Number(b);
  };

  it("asks to pick every sum (or product) equal to the target, and the cards are right exactly when they make it", () => {
    for (const [skillId, tier] of [["math.add", "choi"], ["math.add", "tan"], ["math.mul", "tan"]] as const) {
      for (const d of [1, 3, 5] as const) {
        const got = items(skillId, tier, d);
        expect(got.length, `${skillId} ${tier} d${d}`).toBeGreaterThan(30);
        for (const item of got) {
          const r = validateItem(item);
          expect(r.ok, r.ok ? "" : r.error).toBe(true);
          const target = Number(/bằng (\d+)/.exec(item.prompt)![1]);
          const cards = (item.payload as { cards: Card[] }).cards;
          expect(new Set(cards.map((c) => c.text)).size).toBe(cards.length);
          for (const c of cards) expect(value(c.text) === target, `${item.prompt} ${c.text}`).toBe(c.ok);
          if (tier === "choi" && d === 1) expect(target).toBeLessThanOrEqual(10);
        }
      }
    }
  });

  it("stays out of Mầm, of other skills, and of lists of several questions", () => {
    expect(items("math.add", "mam", 2)).toHaveLength(0);
    expect(items("math.sub", "choi", 2)).toHaveLength(0);
    expect(items("math.mul", "choi", 2)).toHaveLength(0);
    const kinds = Array.from({ length: 200 }, (_, seed) => generateMath({ skillId: "math.add", tier: "choi", difficulty: 3, count: 2, seed })[0]!.minigame);
    expect(kinds).not.toContain("pick-all");
  });
});

describe("balance the scale (Chồi kg, Tán g)", () => {
  type P = { object: { mass: number; asset: string }; unit: string; weights: number[]; label?: string };
  const items = (tier: Tier, difficulty: Difficulty, n = 400) =>
    Array.from({ length: n }, (_, seed) => generateMath({ skillId: "math.length", tier, difficulty, count: 1, seed })[0]!).filter((i) => i.minigame === "balance-scale");

  it("now and then asks to balance an object with weights — kilograms for Chồi, grams for Tán, kg and g together at the top", () => {
    for (const tier of ["choi", "tan"] as const) {
      for (const d of [1, 2, 3, 4, 5] as const) {
        const got = items(tier, d);
        expect(got.length, `${tier} d${d}`).toBeGreaterThan(40);
        for (const item of got) {
          const r = validateItem(item);
          expect(r.ok, r.ok ? "" : r.error).toBe(true);
          const p = item.payload as P;
          expect(p.unit).toBe(tier === "choi" ? "kg" : "g");
          // Từ mức 2, không quả cân nào nặng đúng bằng vật: phải ghép.
          if (d >= 2) expect(p.weights).not.toContain(p.object.mass);
          if (p.label) expect(p.label).toMatch(/^\d+ kg( \d+ g)?$/);
        }
      }
    }
    expect(items("tan", 5).some((i) => (i.payload as P).label)).toBe(true);
    expect(items("tan", 1).some((i) => (i.payload as P).label)).toBe(false);
  });

  it("stays out of Mầm and lists of several questions", () => {
    const kinds = Array.from({ length: 200 }, (_, seed) => generateMath({ skillId: "math.length", tier: "choi", difficulty: 3, count: 2, seed })[0]!.minigame);
    expect(kinds).not.toContain("balance-scale");
  });
});

describe("which is heavier on the scale (Mầm)", () => {
  type P = { compare: { left: { asset: string }; right: { asset: string }; heavier: "left" | "right"; ask: "heavier" | "lighter" } };
  const items = (difficulty: Difficulty, n = 400) =>
    Array.from({ length: n }, (_, seed) => generateMath({ skillId: "math.length", tier: "mam", difficulty, count: 1, seed })[0]!).filter((i) => i.minigame === "balance-scale");

  it("now and then puts two things on a scale — the heavier first, the lighter one too from level 3", () => {
    for (const d of [1, 2, 3, 4, 5] as const) {
      const got = items(d);
      expect(got.length, `d${d}`).toBeGreaterThan(50);
      for (const item of got) {
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
        const p = item.payload as P;
        expect(p.compare.left.asset).not.toBe(p.compare.right.asset);
        expect(item.prompt).toContain(p.compare.ask === "heavier" ? "nặng hơn" : "nhẹ hơn");
        if (d <= 2) expect(p.compare.ask).toBe("heavier");
      }
    }
    expect(items(4).some((i) => (i.payload as P).compare.ask === "lighter")).toBe(true);
  });
});

describe("build a picture from shapes (Mầm, Chồi)", () => {
  type P = { name: string; slots: { shape: string }[]; extras?: unknown[] };
  const items = (tier: Tier, difficulty: Difficulty, n = 300) =>
    Array.from({ length: n }, (_, seed) => generateMath({ skillId: "math.shapes", tier, difficulty, count: 1, seed })[0]!).filter((i) => i.minigame === "shape-build");

  it("now and then asks to build a house, a car, a rocket… — more pieces and spare ones as levels rise", () => {
    for (const tier of ["mam", "choi"] as const) {
      for (const d of [1, 3, 5] as const) {
        const got = items(tier, d);
        expect(got.length, `${tier} d${d}`).toBeGreaterThan(40);
        for (const item of got) {
          const r = validateItem(item);
          expect(r.ok, r.ok ? "" : r.error).toBe(true);
          const p = item.payload as P;
          expect(item.prompt).toContain(p.name);
          if (tier === "mam" && d === 1) {
            expect(p.slots.length).toBeLessThanOrEqual(3);
            expect(p.extras ?? []).toHaveLength(0);
          }
        }
      }
    }
    expect(items("choi", 5).some((i) => ((i.payload as P).extras ?? []).length >= 2)).toBe(true);
    expect(new Set(items("choi", 5).map((i) => (i.payload as P).name)).size).toBeGreaterThanOrEqual(5);
  });
});

describe("put the thing in its place (Mầm)", () => {
  type P = { thing: { name: string }; place: string; where: string };
  const items = (difficulty: Difficulty, n = 300) =>
    Array.from({ length: n }, (_, seed) => generateMath({ skillId: "math.shapes", tier: "mam", difficulty, count: 1, seed })[0]!).filter((i) => i.minigame === "place-it");

  it("now and then asks to put a toy on, under, in or next to the furniture — “next to” only from level 3", () => {
    for (const d of [1, 3, 5] as const) {
      const got = items(d);
      expect(got.length, `d${d}`).toBeGreaterThan(25);
      for (const item of got) {
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
        const p = item.payload as P;
        expect(item.prompt).toContain(p.thing.name);
        if (d === 1) expect(p.where).not.toBe("beside");
      }
    }
    expect(new Set(items(5).map((i) => (i.payload as P).where))).toEqual(new Set(["on", "under", "beside", "in"]));
    expect(Array.from({ length: 100 }, (_, seed) => generateMath({ skillId: "math.shapes", tier: "choi", difficulty: 3, count: 1, seed })[0]!).some((i) => i.minigame === "place-it")).toBe(false);
  });
});

describe("picture graphs (Chồi, comparing numbers)", () => {
  type P = { rows: { asset: string; name: string; count: number }[] };
  const items = (difficulty: Difficulty, n = 300) =>
    Array.from({ length: n }, (_, seed) => generateMath({ skillId: "math.compare", tier: "choi", difficulty, count: 1, seed })[0]!).filter((i) => i.minigame === "picture-graph");

  it("now and then asks to count and fill a picture graph — more rows and bigger counts as levels rise", () => {
    for (const d of [1, 3, 5] as const) {
      const got = items(d);
      expect(got.length, `d${d}`).toBeGreaterThan(20);
      for (const item of got) {
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
        const p = item.payload as P;
        if (d === 1) {
          expect(p.rows).toHaveLength(2);
          expect(Math.max(...p.rows.map((x) => x.count))).toBeLessThanOrEqual(4);
        }
      }
    }
    expect(items(5).some((i) => (i.payload as P).rows.length === 4)).toBe(true);
    expect(Array.from({ length: 100 }, (_, seed) => generateMath({ skillId: "math.compare", tier: "mam", difficulty: 3, count: 1, seed })[0]!).some((i) => i.minigame === "picture-graph")).toBe(false);
  });
});

describe("draw a rectangle on the square grid (Tán, area and perimeter)", () => {
  type P = { cols: number; rows: number; area: number; perimeter?: number };
  const items = (difficulty: Difficulty, n = 300) =>
    Array.from({ length: n }, (_, seed) => generateMath({ skillId: "math.area", tier: "tan", difficulty, count: 1, seed })[0]!).filter((i) => i.minigame === "area-grid");

  it("now and then asks to colour a rectangle of a given area — with a perimeter too from level 3", () => {
    for (const d of [1, 3, 5] as const) {
      const got = items(d);
      expect(got.length, `d${d}`).toBeGreaterThan(40);
      for (const item of got) {
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
        const p = item.payload as P;
        expect(item.prompt).toContain(`${p.area} ô vuông`);
        if (d === 1) expect(p.perimeter).toBeUndefined();
        if (d >= 3) expect(p.perimeter).toBeDefined();
      }
    }
  });
});

describe("read a month calendar (Chồi/Tán, time)", () => {
  type P = { year: number; month: number; ask: { kind: string; by?: number } };
  const items = (tier: "choi" | "tan", difficulty: Difficulty, n = 300) =>
    Array.from({ length: n }, (_, seed) => generateMath({ skillId: "math.time", tier, difficulty, count: 1, seed })[0]!).filter((i) => i.minigame === "calendar-read");

  it("now and then asks a weekday, counts days on or back, or (Tán) finds the first or last weekday", () => {
    for (const [tier, d] of [["choi", 1], ["choi", 4], ["tan", 2], ["tan", 5]] as const) {
      const got = items(tier, d);
      expect(got.length, `${tier} d${d}`).toBeGreaterThan(30);
      for (const item of got) {
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
        const p = item.payload as P;
        if (tier === "choi") expect(p.ask.kind).not.toBe("find");
        if (tier === "choi" && d === 1 && p.ask.kind === "shift") expect(Math.abs(p.ask.by!)).toBe(1);
      }
      if (tier === "tan" && d === 5) expect(got.some((i) => (i.payload as P).ask.kind === "find")).toBe(true);
    }
  });
});

describe("share things equally (Chồi/Tán, division)", () => {
  type P = { total: number; groups: number; remainder?: boolean };
  const items = (tier: "choi" | "tan", difficulty: Difficulty, n = 300) =>
    Array.from({ length: n }, (_, seed) => generateMath({ skillId: "math.div", tier, difficulty, count: 1, seed })[0]!).filter((i) => i.minigame === "share-equal");

  it("now and then asks to share things between friends — with a remainder only in Tán from level 3", () => {
    for (const [tier, d] of [["choi", 1], ["choi", 5], ["tan", 2], ["tan", 4]] as const) {
      const got = items(tier, d);
      expect(got.length, `${tier} d${d}`).toBeGreaterThan(30);
      for (const item of got) {
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
        const p = item.payload as P;
        expect(item.prompt).toContain(`${p.total}`);
        if (tier === "choi" || d < 3) expect(p.remainder).toBeUndefined();
        if (tier === "choi") expect(p.groups).toBeLessThanOrEqual(4);
      }
      if (tier === "tan" && d === 4) expect(got.some((i) => (i.payload as P).remainder)).toBe(true);
    }
  });
});

describe("put things in order of size (Mầm, measuring)", () => {
  type P = { sizes: number[]; order: string; style?: string };
  const items = (difficulty: Difficulty, n = 300) =>
    Array.from({ length: n }, (_, seed) => generateMath({ skillId: "math.length", tier: "mam", difficulty, count: 1, seed })[0]!).filter((i) => i.minigame === "size-order");

  it("now and then asks to tap things from smallest to biggest — three at first, towers and the other way round later", () => {
    for (const d of [1, 3, 5] as const) {
      const got = items(d);
      expect(got.length, `d${d}`).toBeGreaterThan(30);
      for (const item of got) {
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
        const p = item.payload as P;
        if (d === 1) {
          expect(p.order).toBe("small-first");
          expect(p.sizes).toHaveLength(3);
        }
        const sorted = [...p.sizes].sort((a, b) => a - b);
        expect(p.sizes).not.toEqual(sorted);
        expect(p.sizes).not.toEqual([...sorted].reverse());
      }
      if (d === 5) expect(got.some((i) => (i.payload as P).style === "tower")).toBe(true);
    }
  });
});

describe("spot the difference (Mầm/Chồi, shapes)", () => {
  type P = { cols: number; rows: number; left: (string | null)[]; right: (string | null)[] };
  const items = (tier: "mam" | "choi", difficulty: Difficulty, n = 300) =>
    Array.from({ length: n }, (_, seed) => generateMath({ skillId: "math.shapes", tier, difficulty, count: 1, seed })[0]!).filter((i) => i.minigame === "spot-difference");
  const diffs = (p: P) => p.left.filter((a, k) => a !== p.right[k]).length;

  it("now and then shows two pictures of shapes — small with one difference at first, bigger with more later", () => {
    for (const [tier, d] of [["mam", 1], ["mam", 5], ["choi", 3]] as const) {
      const got = items(tier, d);
      expect(got.length, `${tier} d${d}`).toBeGreaterThan(20);
      for (const item of got) {
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
        expect(item.prompt).toContain(`${diffs(item.payload as P)} chỗ khác`);
      }
    }
    for (const item of items("mam", 1)) {
      expect(item.payload).toMatchObject({ cols: 2, rows: 2 });
      expect(diffs(item.payload as P)).toBe(1);
    }
    expect(items("mam", 5).every((i) => diffs(i.payload as P) >= 3)).toBe(true);
  });
});

describe("code a path (Chồi/Tán, patterns)", () => {
  type P = { cols: number; rows: number; walls: unknown[]; maxSteps: number; start: [number, number]; goal: [number, number] };
  const items = (tier: "choi" | "tan", difficulty: Difficulty, n = 300) =>
    Array.from({ length: n }, (_, seed) => generateMath({ skillId: "math.patterns", tier, difficulty, count: 1, seed })[0]!).filter((i) => i.minigame === "code-path");

  it("now and then asks to program the rabbit to the carrot — small open maps first, bigger maps with stones later", () => {
    for (const [tier, d] of [["choi", 1], ["choi", 4], ["tan", 5]] as const) {
      const got = items(tier, d);
      expect(got.length, `${tier} d${d}`).toBeGreaterThan(20);
      for (const item of got) {
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
      }
    }
    for (const item of items("choi", 1)) expect((item.payload as P).walls).toHaveLength(0);
    expect(items("tan", 5).every((i) => (i.payload as P).walls.length >= 3 && (i.payload as P).cols >= 5)).toBe(true);
  });
});
