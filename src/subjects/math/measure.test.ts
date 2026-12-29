import { describe, expect, it } from "vitest";
import { getPlugin } from "../../minigames/registry";
import type { Difficulty, Item, Tier } from "../../content/types";
import vi from "../../i18n/vi.adult.json";
import { formatMoney, formatNumber, generateMeasure, MEASURE_SKILLS } from "./measure";

const TIERS: Record<string, Tier[]> = { "math.compare": ["mam", "choi", "tan"], "math.time": ["choi", "tan"], "math.money": ["choi", "tan"] };
const DIFFS: Difficulty[] = [1, 2, 3, 4, 5];

function all(skillId: string, tier: Tier, difficulty: Difficulty, seeds = 60): Item[] {
  return Array.from({ length: seeds }, (_, seed) => generateMeasure({ skillId, tier, difficulty, count: 1, seed: seed * 7919 + 13 })[0]!);
}

/** Đáp án đúng của câu (theo kiểu chơi). */
function answerOf(item: Item): string {
  const p = item.payload as { answerId?: string; choices?: { id: string; text?: string; asset?: string }[]; answer?: number; tokens?: string[] };
  if (item.minigame === "multiple-choice") {
    const c = p.choices!.find((x) => x.id === p.answerId)!;
    return c.text ?? c.asset!;
  }
  if (item.minigame === "number-input") return String(p.answer);
  if (item.minigame === "clock-set") {
    const c = item.payload as { hour: number; minute: number };
    return `${c.hour}:${c.minute}`;
  }
  return p.tokens!.join(" ");
}

describe("measure generator", () => {
  it("covers exactly the three measure skills", () => {
    expect(MEASURE_SKILLS).toEqual(["math.compare", "math.time", "math.money"]);
  });

  it("produces valid, playable payloads with distinct choices for every skill, tier and difficulty", () => {
    for (const skillId of MEASURE_SKILLS) {
      for (const tier of TIERS[skillId]!) {
        for (const d of DIFFS) {
          for (const item of all(skillId, tier, d)) {
            expect(item.skillId).toBe(skillId);
            expect(item.tier).toBe(tier);
            expect(item.hints).toHaveLength(3);
            const parsed = getPlugin(item.minigame).payloadSchema.safeParse(item.payload);
            expect(parsed.success, `${item.id} ${JSON.stringify(item.payload)}`).toBe(true);
            const choices = (item.payload as { choices?: { text?: string; asset?: string; count?: number }[] }).choices;
            if (choices && item.minigame === "multiple-choice") expect(choices.length, item.id).toBeGreaterThanOrEqual(item.tier === "mam" ? 2 : 3);
            if (choices) {
              const keys = choices.map((c) => `${c.text}|${c.asset}|${c.count}`);
              expect(new Set(keys).size, item.id).toBe(keys.length);
            }
          }
        }
      }
    }
  });

  it("labels every mistake it can report, with a tip for parents", () => {
    const tags = new Set<string>();
    for (const skillId of MEASURE_SKILLS)
      for (const tier of TIERS[skillId]!)
        for (const d of DIFFS)
          for (const item of all(skillId, tier, d, 40)) {
            const p = item.payload as { choices?: { errorTag?: string }[]; errorTags?: { tag: string }[] };
            for (const c of p.choices ?? []) if (c.errorTag) tags.add(c.errorTag);
            for (const e of p.errorTags ?? []) tags.add(e.tag);
          }
    expect(tags.size).toBeGreaterThanOrEqual(8);
    for (const tag of tags) {
      const key = tag.replaceAll(".", "_") as keyof typeof vi.errorTags;
      expect(vi.errorTags[key], tag).toBeTruthy();
      expect(vi.homeTips[key as keyof typeof vi.homeTips], tag).toBeTruthy();
    }
  });

  it("is deterministic per seed and varied across seeds", () => {
    const a = generateMeasure({ skillId: "math.money", tier: "choi", difficulty: 3, count: 1, seed: 42 });
    const b = generateMeasure({ skillId: "math.money", tier: "choi", difficulty: 3, count: 1, seed: 42 });
    expect(a).toEqual(b);
    for (const skillId of MEASURE_SKILLS) {
      const ids = new Set(all(skillId, "tan", 3).map((i) => i.id));
      expect(ids.size, skillId).toBeGreaterThan(10);
    }
  });

  it("asks 4–5-year-olds to compare groups of pictures they can count", () => {
    for (const d of [1, 2, 3] as Difficulty[]) {
      for (const item of all("math.compare", "mam", d)) {
        const p = item.payload as { choices: { id: string; count?: number; asset?: string }[]; answerId: string };
        expect(p.choices.every((c) => c.asset && c.count && c.count <= 10)).toBe(true);
        const counts = p.choices.map((c) => c.count!);
        const want = item.prompt.includes("ít hơn") ? Math.min(...counts) : Math.max(...counts);
        expect(p.choices.find((c) => c.id === p.answerId)!.count).toBe(want);
        expect(new Set(counts).size).toBe(counts.length);
      }
    }
  });

  it("gets comparison signs right", () => {
    for (const item of all("math.compare", "choi", 2, 200)) {
      const m = item.prompt.match(/^(\d[\d\u00a0]*) \? (\d[\d\u00a0]*)/);
      if (!m) continue;
      const [a, b] = [Number(m[1]!.replaceAll("\u00a0", "")), Number(m[2]!.replaceAll("\u00a0", ""))];
      expect(answerOf(item)).toBe(a < b ? "<" : a > b ? ">" : "=");
    }
  });

  it("orders numbers from smallest to largest", () => {
    for (const item of all("math.compare", "tan", 4, 100).filter((i) => i.minigame === "order-sequence")) {
      const nums = (item.payload as { tokens: string[] }).tokens.map((t) => Number(t.replaceAll("\u00a0", "")));
      expect(nums).toEqual([...nums].sort((x, y) => x - y));
      expect(new Set(nums).size).toBe(nums.length);
    }
  });

  it("reads clocks: the clock face shown matches the answer", () => {
    let clocks = 0;
    for (const item of all("math.time", "choi", 3, 120)) {
      if (item.minigame === "clock-set") continue;
      const p = item.payload as { visuals?: { asset: string }[]; choices: { id: string; text?: string; asset?: string }[]; answerId: string };
      const answer = p.choices.find((c) => c.id === p.answerId)!;
      const face = (answer.asset ?? p.visuals?.[0]?.asset)!;
      const m = face.match(/^clock-(\d+)(-30)?$/);
      if (!m) continue; // câu về thứ trong tuần
      clocks++;
      const spoken = answer.text ?? item.prompt;
      expect(spoken).toContain(m[2] ? `${m[1]} giờ 30 phút` : `${m[1]} giờ`);
    }
    expect(clocks).toBeGreaterThan(60);
  });

  it("sets clocks: Chồi moves only the short hand, Tán both hands, finer minutes as it gets harder", () => {
    const sets = (tier: Tier, d: Difficulty) =>
      all("math.time", tier, d, 200).filter((i) => i.minigame === "clock-set") as (Item & { payload: { hour: number; minute: number; move: string } })[];
    for (const [tier, d] of [["choi", 1], ["choi", 4], ["tan", 2], ["tan", 3], ["tan", 5]] as [Tier, Difficulty][]) {
      const items = sets(tier, d);
      expect(items.length, `${tier} ${d}`).toBeGreaterThan(15);
      for (const item of items) {
        const { hour, minute, move } = item.payload;
        expect(item.prompt).toBe(`Chỉnh đồng hồ chỉ ${hour} giờ${minute ? ` ${minute} phút` : ""}.`);
        expect(move).toBe(tier === "choi" ? "hour" : "both");
        if (tier === "choi") expect(minute % 30).toBe(0);
        if (tier === "tan" && d <= 2) expect(minute % 30).toBe(0);
        if (tier === "tan" && d === 3) expect(minute % 15).toBe(0);
      }
    }
    expect(sets("choi", 1).every((i) => i.payload.minute === 0)).toBe(true);
    expect(sets("tan", 5).some((i) => i.payload.minute % 15 !== 0)).toBe(true);
  });

  it("asks the child to pay exact prices from a wallet of real Vietnamese notes", () => {
    for (const [tier, d] of [["choi", 1], ["choi", 4], ["tan", 3], ["tan", 5]] as [Tier, Difficulty][]) {
      const pays = all("math.money", tier, d, 200).filter((i) => i.minigame === "money-pay");
      expect(pays.length, `${tier} ${d}`).toBeGreaterThan(20);
      for (const item of pays) {
        const p = item.payload as { price: number; notes: number[]; asset: string };
        expect(item.prompt).toContain(formatMoney(p.price));
        if (tier === "choi") expect(p.price).toBeLessThanOrEqual(d <= 2 ? 10000 : 20000);
        expect(Math.max(...p.notes)).toBeGreaterThanOrEqual(p.price >= 10000 ? 10000 : 5000);
      }
    }
  });

  it("adds up money correctly and formats it the Vietnamese way", () => {
    expect(formatMoney(5000)).toBe("5.000 đồng");
    expect(formatMoney(100000)).toBe("100.000 đồng");
    expect(formatNumber(45213)).toBe("45\u00a0213");
    for (const item of all("math.money", "choi", 1, 100)) {
      const notes = [...item.prompt.matchAll(/(\d[\d.]*) đồng/g)].map((m) => Number(m[1]!.replaceAll(".", "")));
      if (!item.prompt.startsWith("Em có")) continue;
      const total = notes.reduce((s, n) => s + n, 0);
      expect(answerOf(item)).toBe(formatMoney(total));
    }
  });
});
