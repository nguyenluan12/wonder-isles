import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Difficulty, Item, PatternNextPayload, Tier } from "../../content/types";
import { validateItem } from "../../content/validate";
import { generateMath } from "./generator";
import { generatePatterns, PATTERN_SKILL } from "./patterns";

const diffArb = fc.constantFrom<Difficulty>(1, 2, 3, 4, 5);
const tierArb = fc.constantFrom<Tier>("mam", "choi", "tan");
const gen = (tier: Tier, difficulty: Difficulty, seed: number, count = 1) => generatePatterns({ skillId: PATTERN_SKILL, tier, difficulty, count, seed });
const payload = (item: Item) => item.payload as PatternNextPayload;
const answerOf = (p: PatternNextPayload) => p.choices.find((c) => c.id === p.answerId)!;
const isNumbers = (p: PatternNextPayload) => p.cells.some((c) => c?.text !== undefined);

describe("generatePatterns (Bãi Hình Khối — Tìm quy luật)", () => {
  it("only produces valid pattern items with one empty box, at every age band and difficulty", () => {
    fc.assert(
      fc.property(tierArb, diffArb, fc.integer(), (tier, d, seed) => {
        for (const item of gen(tier, d, seed, 3)) {
          const r = validateItem(item);
          expect(r.ok, r.ok ? "" : `${item.id}: ${r.error}`).toBe(true);
          expect(item.minigame).toBe("pattern-next");
          expect(item.skillId).toBe(PATTERN_SKILL);
          expect(new Set(payload(item).choices.map((c) => c.asset ?? c.text)).size).toBe(payload(item).choices.length);
        }
      }),
    );
  });

  it("gives Mầm picture rows only, and Tán number rows only", () => {
    fc.assert(
      fc.property(diffArb, fc.integer(), (d, seed) => {
        expect(isNumbers(payload(gen("mam", d, seed)[0]))).toBe(false);
        expect(isNumbers(payload(gen("tan", d, seed)[0]))).toBe(true);
      }),
    );
  });

  it("hides a picture that the repeating group really puts there, with the whole group shown before the gap", () => {
    fc.assert(
      fc.property(fc.constantFrom<Tier>("mam", "choi"), diffArb, fc.integer(), (tier, d, seed) => {
        const p = payload(gen(tier, d, seed)[0]);
        if (isNumbers(p)) return;
        const u = p.unit!;
        const gap = p.cells.indexOf(null);
        expect(gap).toBeGreaterThanOrEqual(u);
        const at = (i: number) => (i === gap ? answerOf(p).asset : p.cells[i]!.asset);
        p.cells.forEach((_, i) => expect(at(i), `cell ${i}`).toBe(at(i % u)));
        for (const c of p.choices) if (c.id !== p.answerId) expect(c.errorTag).toBe("pattern.repeat");
      }),
    );
  });

  it("keeps a steady step in Chồi number rows, so the missing number follows the rule", () => {
    fc.assert(
      fc.property(fc.constantFrom<Difficulty>(3, 4, 5), fc.integer(), (d, seed) => {
        const p = payload(gen("choi", d, seed)[0]);
        if (!isNumbers(p)) return;
        const gap = p.cells.indexOf(null);
        const values = p.cells.map((c, i) => Number(i === gap ? answerOf(p).text : c!.text));
        const step = values[1]! - values[0]!;
        expect(step).not.toBe(0);
        values.forEach((v, i) => i > 0 && expect(v - values[i - 1]!).toBe(step));
        expect(values.every((v) => v >= 0)).toBe(true);
      }),
    );
  });

  it("is reached through the math generator", () => {
    const [item] = generateMath({ skillId: PATTERN_SKILL, tier: "choi", difficulty: 2, count: 1, seed: 7 });
    expect(item.minigame).toBe("pattern-next");
  });
});
