import { describe, expect, it } from "vitest";
import type { Difficulty, Item, Tier } from "../../content/types";
import vi from "../../i18n/vi.adult.json";
import { getPlugin } from "../../minigames/registry";
import { generateMath } from "./generator";
import { COMPARE_THINGS, generateWorkshop, WORKSHOP_SKILLS } from "./workshop";

const TIERS: Record<string, Tier[]> = { "math.length": ["choi", "tan"], "math.fraction": ["tan"], "math.area": ["tan"] };
const DIFFS: Difficulty[] = [1, 2, 3, 4, 5];

function all(skillId: string, tier: Tier, difficulty: Difficulty, seeds = 80): Item[] {
  return Array.from({ length: seeds }, (_, seed) => generateWorkshop({ skillId, tier, difficulty, count: 1, seed: seed * 7919 + 13 })[0]!);
}

type P = { answerId?: string; answer?: number; choices?: { id: string; text?: string; asset?: string; count?: number; errorTag?: string }[]; errorTags?: { value: number; tag: string }[]; visuals?: { asset: string; count: number }[] };

describe("Xưởng Thước Đo generator", () => {
  it("covers length, fractions and perimeter/area, reachable through generateMath", () => {
    expect(WORKSHOP_SKILLS).toEqual(["math.length", "math.fraction", "math.area"]);
    expect(generateMath({ skillId: "math.area", tier: "tan", difficulty: 2, count: 1, seed: 5 })[0]!.skillId).toBe("math.area");
  });

  it("produces valid payloads: 3 distinct choices, number answers within the keypad, mistakes never equal to the answer", () => {
    for (const skillId of WORKSHOP_SKILLS)
      for (const tier of TIERS[skillId]!)
        for (const d of DIFFS)
          for (const item of all(skillId, tier, d)) {
            expect(item.skillId).toBe(skillId);
            expect(item.hints).toHaveLength(3);
            const parsed = getPlugin(item.minigame).payloadSchema.safeParse(item.payload);
            expect(parsed.success, `${item.id} ${JSON.stringify(item.payload)}`).toBe(true);
            const p = item.payload as P;
            if (item.minigame === "multiple-choice" || item.minigame === "ruler-read") {
              expect(p.choices!.length, item.id).toBe(3);
              const keys = p.choices!.map((c) => c.text);
              expect(new Set(keys).size, item.id).toBe(3);
            } else {
              expect(item.minigame).toBe("number-input");
              expect(p.answer!, item.id).toBeGreaterThan(0);
              expect(p.answer!, item.id).toBeLessThan(10000);
              for (const e of p.errorTags ?? []) expect(e.value, item.id).not.toBe(p.answer);
            }
          }
  });

  it("labels every mistake it can report, with a tip for parents", () => {
    const tags = new Set<string>();
    for (const skillId of WORKSHOP_SKILLS)
      for (const tier of TIERS[skillId]!)
        for (const d of DIFFS)
          for (const item of all(skillId, tier, d, 40)) {
            const p = item.payload as P;
            for (const c of p.choices ?? []) if (c.errorTag) tags.add(c.errorTag);
            for (const e of p.errorTags ?? []) tags.add(e.tag);
          }
    expect([...tags].sort()).toEqual(["area.area", "area.mixup", "area.perimeter", "fraction.compare", "fraction.of", "fraction.part", "length.calc", "length.convert", "length.ruler", "length.unit"]);
    for (const tag of tags) {
      const key = tag.replaceAll(".", "_") as keyof typeof vi.errorTags;
      expect(vi.errorTags[key], tag).toBeTruthy();
      expect(vi.homeTips[key as keyof typeof vi.homeTips], tag).toBeTruthy();
    }
  });

  it("keeps Chồi to grade-2 units (cm, m, kg, l) and whole-metre conversions", () => {
    for (const d of DIFFS)
      for (const item of all("math.length", "choi", d)) {
        expect(item.prompt, item.id).not.toMatch(/(?<![\p{L}\d])(km|g|ml)(?!\p{L})/u);
        // Câu đọc thước có phương án là số đo (cm), không phải tên đơn vị.
        if (item.minigame === "ruler-read") continue;
        for (const c of (item.payload as P).choices ?? []) expect(["cm", "m", "kg", "l"], item.id).toContain(c.text);
      }
  });

  it("draws the fraction strip: k red cells and the rest white, and the answer is k/n", () => {
    const strips = DIFFS.flatMap((d) => all("math.fraction", "tan", d)).filter((i) => i.id.includes(":shade:"));
    expect(strips.length).toBeGreaterThan(40);
    for (const item of strips) {
      const p = item.payload as P;
      const [red, white] = p.visuals!;
      expect(red!.asset).toBe("red");
      expect(white!.asset).toBe("white");
      expect(p.choices!.find((c) => c.id === p.answerId)!.text).toBe(`${red!.count}/${red!.count + white!.count}`);
    }
  });

  it("computes perimeter and area correctly, and flags mixing them up", () => {
    const items = DIFFS.flatMap((d) => all("math.area", "tan", d));
    for (const item of items) {
      const p = item.payload as P;
      const m = /(?:dài|cạnh) (\d+) cm(?:, rộng (\d+) cm)?/.exec(item.prompt);
      if (!m) continue; // tìm cạnh từ chu vi
      const a = Number(m[1]);
      const b = m[2] ? Number(m[2]) : a;
      if (item.prompt.includes("Chu vi")) expect(p.answer, item.id).toBe((a + b) * 2);
      else expect(p.answer, item.id).toBe(a * b);
    }
    expect(items.some((i) => (i.payload as P).errorTags?.some((e) => e.tag === "area.mixup"))).toBe(true);
    const sides = items.filter((i) => i.id.includes(":side:"));
    expect(sides.length).toBeGreaterThan(5);
    for (const item of sides) expect(Number(/chu vi (\d+) cm/.exec(item.prompt)![1])).toBe((item.payload as P).answer! * 4);
  });

  it("converts units correctly", () => {
    for (const d of DIFFS)
      for (const tier of ["choi", "tan"] as const)
        for (const item of all("math.length", tier, d)) {
          const p = item.payload as P;
          const conv = /^(\d) (m|km|kg|l) = \? (cm|m|g|ml)$/.exec(item.prompt);
          if (conv) expect(p.answer, item.id).toBe(Number(conv[1]) * (conv[2] === "m" ? 100 : 1000));
          const mixed = /^(\d) (m|km|kg|l) (\d+) (cm|m|g|ml) = \?/.exec(item.prompt);
          if (mixed) expect(p.answer, item.id).toBe(Number(mixed[1]) * (mixed[2] === "m" ? 100 : 1000) + Number(mixed[3]));
        }
  });

  it("is deterministic per seed and varied across seeds", () => {
    const a = generateWorkshop({ skillId: "math.fraction", tier: "tan", difficulty: 3, count: 2, seed: 42 });
    expect(generateWorkshop({ skillId: "math.fraction", tier: "tan", difficulty: 3, count: 2, seed: 42 })).toEqual(a);
    for (const skillId of WORKSHOP_SKILLS) expect(new Set(all(skillId, "tan", 3).map((i) => i.id)).size, skillId).toBeGreaterThan(25);
  });

  it("lets 4–5-year-olds compare big and small, heavy and light, tall and short by pictures only", () => {
    const tags = new Set<string>();
    for (const d of DIFFS)
      for (const item of all("math.length", "mam", d, 60)) {
        expect(item.minigame, item.id).toBe("multiple-choice");
        const p = item.payload as P;
        expect(getPlugin("multiple-choice").payloadSchema.safeParse(p).success, item.id).toBe(true);
        expect(p.choices!.length, item.id).toBe(d >= 4 ? 3 : 2);
        expect(p.choices!.every((c) => c.asset && !c.text), item.id).toBe(true);
        const m = /(to|nhỏ|nặng|nhẹ|cao|thấp) (hơn|nhất)\?$/.exec(item.prompt);
        expect(m, item.prompt).toBeTruthy();
        const [, word] = m!;
        const dim = word === "to" || word === "nhỏ" ? "size" : word === "nặng" || word === "nhẹ" ? "weight" : "height";
        const more = word === "to" || word === "nặng" || word === "cao";
        const rank = (asset: string) => COMPARE_THINGS[dim].find((t) => t.asset === asset)!.rank;
        const answer = rank(p.answerId!);
        for (const c of p.choices!) {
          if (c.id === p.answerId) continue;
          tags.add(c.errorTag!);
          // Chênh lệch rõ ràng: không có cặp "mèo – gà" khó đoán.
          expect(more ? answer - rank(c.id) : rank(c.id) - answer, `${item.prompt} ${c.id}`).toBeGreaterThanOrEqual(2);
        }
      }
    expect([...tags]).toEqual(["length.compare"]);
    expect(vi.errorTags.length_compare).toBeTruthy();
    expect(vi.homeTips.length_compare).toBeTruthy();
  });

  it("puts objects on a ruler: from 0 for beginners, from another mark later, with the end-mark mistake offered", () => {
    type R = { start: number; length: number; answerId: string; choices: { id: string; text: string; errorTag?: string }[] };
    const rulers = (tier: Tier, d: Difficulty) => all("math.length", tier, d, 200).filter((i) => i.minigame === "ruler-read").map((i) => i.payload as R);
    const easy = rulers("choi", 1);
    expect(easy.length).toBeGreaterThan(10);
    expect(easy.every((p) => p.start === 0)).toBe(true);
    const hard = rulers("tan", 4);
    expect(hard.length).toBeGreaterThan(10);
    for (const p of hard) {
      expect(p.start).toBeGreaterThan(0);
      expect(p.choices.find((c) => c.id === p.answerId)!.text).toBe(String(p.length));
      expect(p.choices.find((c) => c.text === String(p.start + p.length))?.errorTag).toBe("length.ruler");
    }
  });
});
