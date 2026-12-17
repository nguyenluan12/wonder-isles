import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Difficulty, NumberInputPayload, Tier } from "../../content/types";
import { validateItem } from "../../content/validate";
import { mulberry32 } from "../../lib/random";
import { generateMulDiv, MULDIV_SPECS, mulDivProblem } from "./muldiv";

const tierArb = fc.constantFrom<Exclude<Tier, "mam">>("choi", "tan");
const diffArb = fc.constantFrom<Difficulty>(1, 2, 3, 4, 5);
const skillArb = fc.constantFrom("math.mul", "math.div");

describe("mulDivProblem", () => {
  it("multiplies a table factor by 1–9 (or 10) and divides exactly", () => {
    fc.assert(
      fc.property(tierArb, diffArb, skillArb, fc.integer(), (tier, difficulty, skillId, seed) => {
        const spec = MULDIV_SPECS[tier][difficulty];
        const p = mulDivProblem(skillId, spec, mulberry32(seed));
        if (skillId === "math.mul") {
          expect(p.answer).toBe(p.a * p.b);
        } else {
          expect(p.a % p.b).toBe(0);
          expect(p.answer).toBe(p.a / p.b);
          expect(p.b).toBeGreaterThan(1);
        }
        expect(p.answer).toBeGreaterThan(0);
      }),
    );
  });

  it("uses only the tables of the spec for Chồi", () => {
    fc.assert(
      fc.property(diffArb, fc.integer(), (difficulty, seed) => {
        const spec = MULDIV_SPECS.choi[difficulty];
        const p = mulDivProblem("math.mul", spec, mulberry32(seed));
        expect(spec.tables).toContain(p.a);
      }),
    );
  });
});

describe("generateMulDiv", () => {
  it("produces valid number-input items", () => {
    fc.assert(
      fc.property(tierArb, diffArb, skillArb, fc.integer(), (tier, difficulty, skillId, seed) => {
        const [item] = generateMulDiv({ skillId, tier, difficulty, count: 1, seed });
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
        expect(item.minigame).toBe("number-input");
        for (const t of (item.payload as NumberInputPayload).errorTags ?? []) {
          expect(t.value).not.toBe((item.payload as NumberInputPayload).answer);
        }
      }),
    );
  });

  it("shows equal groups for small Chồi multiplications", () => {
    const [item] = generateMulDiv({ skillId: "math.mul", tier: "choi", difficulty: 1, count: 1, seed: 4 });
    const p = item.payload as NumberInputPayload;
    expect(p.visuals?.length).toBeGreaterThan(1);
    expect(new Set(p.visuals?.map((v) => v.count)).size).toBe(1);
  });

  it("writes word problems at Tán difficulty 5", () => {
    const [item] = generateMulDiv({ skillId: "math.div", tier: "tan", difficulty: 5, count: 1, seed: 2 });
    expect((item.payload as NumberInputPayload).expression).toBeUndefined();
    expect(item.prompt).toMatch(/giỏ/);
  });

  it("tags adding instead of multiplying", () => {
    const [item] = generateMulDiv({ skillId: "math.mul", tier: "tan", difficulty: 1, count: 1, seed: 9 });
    expect((item.payload as NumberInputPayload).errorTags?.map((t) => t.tag)).toContain("mul.added-instead");
  });
});
