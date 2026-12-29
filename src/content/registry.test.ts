import { describe, expect, it } from "vitest";
import { findRegion, SUBJECTS } from "./registry";
import { IslandSchema, RegionSchema, SkillSchema } from "./schema";
import { SESSION_RULES } from "../core/session";
import { TIERS, type Difficulty, type Region, type SubjectModule } from "./types";
import { validateItem, validateLesson } from "./validate";

const DIFFICULTIES: Difficulty[] = [1, 2, 3, 4, 5];

describe.each(SUBJECTS.map((s) => [s.id, s] as [string, SubjectModule]))("subject %s", (_id, subject) => {
  const skillIds = new Set(subject.skills.map((s) => s.id));

  it("has a valid island", () => {
    expect(IslandSchema.safeParse(subject.island).success).toBe(true);
  });

  it("has valid skills", () => {
    for (const skill of subject.skills) expect(SkillSchema.safeParse(skill).success).toBe(true);
  });

  it("has valid regions on its own island that use known skills", () => {
    for (const region of subject.regions) {
      expect(RegionSchema.safeParse(region).success).toBe(true);
      expect(region.islandId).toBe(subject.island.id);
      for (const s of region.skills) expect(skillIds).toContain(s);
    }
  });

  it("starts every region with a lesson and ends it with a challenge", () => {
    for (const region of subject.regions) {
      expect(region.nodes[0].kind).toBe("lesson");
      expect(region.nodes[region.nodes.length - 1].kind).toBe("challenge");
    }
  });

  it("has only valid bank items that use known skills", () => {
    for (const item of subject.items ?? []) {
      const r = validateItem(item);
      expect(r.ok, r.ok ? "" : r.error).toBe(true);
      expect(skillIds).toContain(item.skillId);
    }
  });

  it("has only valid lessons for known regions", () => {
    const regionIds = new Set(subject.regions.map((r) => r.id));
    for (const lesson of subject.lessons) {
      const r = validateLesson(lesson);
      expect(r.ok, r.ok ? "" : r.error).toBe(true);
      expect(regionIds).toContain(lesson.regionId);
    }
  });

  const regionTiers = (region: Region) =>
    TIERS.filter((tier) => subject.skills.some((s) => region.skills.includes(s.id) && s.tiers.includes(tier)));

  it("gives every try step in its lessons its own id", () => {
    const ids = subject.lessons.flatMap((l) => l.steps.flatMap((s) => (s.type === "try" ? [s.item.id] : [])));
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it("offers every region to at least one tier", () => {
    for (const region of subject.regions) expect(regionTiers(region).length, region.id).toBeGreaterThan(0);
  });

  it("has exactly one Khám phá lesson per region and tier it offers", () => {
    for (const region of subject.regions) {
      for (const tier of regionTiers(region)) {
        const lessons = subject.lessons.filter((l) => l.regionId === region.id && l.tier === tier);
        expect(lessons, `${region.id}/${tier}`).toHaveLength(1);
      }
    }
  });

  it("has no two bank items that are exactly the same question", () => {
    const seen = new Map<string, string>();
    for (const item of subject.items ?? []) {
      const key = JSON.stringify([item.skillId, item.tier, item.minigame, item.prompt, item.payload]);
      expect(seen.get(key), `${item.id} lặp lại ${seen.get(key)}`).toBeUndefined();
      seen.set(key, item.id);
    }
  });

  it("never asks the same written question twice in a tier with the same right answer", () => {
    const seen = new Map<string, string>();
    for (const item of subject.items ?? []) {
      if (item.minigame !== "multiple-choice") continue;
      const p = item.payload as { choices: { id: string; text?: string }[]; answerId: string; passage?: string };
      // Câu chọn hình (cùng đáp án, khác hình sai) là luyện lại có chủ ý — chỉ xét đáp án bằng chữ.
      const right = p.choices.find((c) => c.id === p.answerId);
      if (!right?.text) continue;
      const key = JSON.stringify([item.tier, item.prompt, p.passage ?? "", right.text]);
      expect(seen.get(key), `${item.id} hỏi lại câu của ${seen.get(key)}`).toBeUndefined();
      seen.set(key, item.id);
    }
  });

  it("has enough bank items for a full challenge in every region and tier", () => {
    if (subject.generate) return;
    for (const region of subject.regions) {
      for (const tier of regionTiers(region)) {
        const count = (subject.items ?? []).filter((i) => i.tier === tier && region.skills.includes(i.skillId)).length;
        expect(count, `${region.id}/${tier}`).toBeGreaterThanOrEqual(SESSION_RULES.challengeMaxItems);
      }
    }
  });

  it("has bank items for every tier each skill declares", () => {
    if (subject.generate) return;
    for (const skill of subject.skills) {
      for (const tier of skill.tiers) {
        const has = (subject.items ?? []).some((i) => i.skillId === skill.id && i.tier === tier);
        expect(has, `${skill.id}/${tier}`).toBe(true);
      }
    }
  });

  it("only uses each skill at tiers it declares", () => {
    const tiersOf = new Map(subject.skills.map((s) => [s.id, s.tiers]));
    for (const item of subject.items ?? []) expect(tiersOf.get(item.skillId), item.id).toContain(item.tier);
  });

  it("generates valid items for every skill, tier and difficulty", () => {
    if (!subject.generate) return;
    for (const skill of subject.skills) {
      for (const tier of skill.tiers) {
        for (const difficulty of DIFFICULTIES) {
          const items = subject.generate({ skillId: skill.id, tier, difficulty, count: 20, seed: 1 });
          for (const item of items) {
            const r = validateItem(item);
            expect(r.ok, r.ok ? "" : r.error).toBe(true);
          }
        }
      }
    }
  });
});

describe("registry", () => {
  it("has globally unique skill, region and node ids", () => {
    const skills = SUBJECTS.flatMap((s) => s.skills.map((k) => k.id));
    const regions = SUBJECTS.flatMap((s) => s.regions.map((r) => r.id));
    const nodes = SUBJECTS.flatMap((s) => s.regions.flatMap((r) => r.nodes.map((n) => n.id)));
    expect(new Set(skills).size).toBe(skills.length);
    expect(new Set(regions).size).toBe(regions.length);
    expect(new Set(nodes).size).toBe(nodes.length);
  });

  it("registers the five islands", () => {
    expect(SUBJECTS.map((s) => s.id)).toEqual(["math", "vietnamese", "english", "physics", "life"]);
  });

  it("finds a region with its subject", () => {
    const found = findRegion("rung-cong-tru");
    expect(found?.subject.id).toBe("math");
    expect(found?.region.name).toBe("Rừng Cộng Trừ");
    expect(findRegion("nope")).toBeNull();
  });
});

describe("mistake labels", () => {
  /** Mọi chuỗi nằm ở khóa errorTag / tag / misconceptionTag trong dữ liệu. */
  function collectTags(value: unknown, out: Set<string>): Set<string> {
    if (Array.isArray(value)) for (const v of value) collectTags(v, out);
    else if (value && typeof value === "object")
      for (const [k, v] of Object.entries(value)) {
        if ((k === "errorTag" || k === "tag" || k === "misconceptionTag") && typeof v === "string") out.add(v);
        else collectTags(v, out);
      }
    return out;
  }

  it("names every mistake in the banks, lessons and mini-games, with a tip for parents", async () => {
    const vi = (await import("../i18n/vi.adult.json")).default as { errorTags: Record<string, string>; homeTips: Record<string, string> };
    const tags = new Set(["sort.wrong", "hazard.safe", "match.wrong", "order.wrong"]);
    for (const s of SUBJECTS) {
      collectTags(s.items ?? [], tags);
      collectTags(s.lessons, tags);
    }
    expect(tags.size).toBeGreaterThan(60);
    const missing = [...tags].filter((t) => !vi.errorTags[t.replaceAll(".", "_")] || !vi.homeTips[t.replaceAll(".", "_")]);
    expect(missing).toEqual([]);
  });
});

describe("region stories", () => {
  it("gives every region's guardian a line of its own in the opening story", async () => {
    const vi = (await import("../i18n/vi.json")).default as { story: { region: Record<string, string> } };
    const missing = SUBJECTS.flatMap((s) => s.regions.map((r) => r.id)).filter((id) => !vi.story.region?.[id]);
    expect(missing).toEqual([]);
  });
});

describe("payload fields", () => {
  it("has no unknown fields in bank or lesson payloads (a typo would be dropped silently)", async () => {
    const { PAYLOAD_SCHEMAS } = await import("./payloads");
    const items = SUBJECTS.flatMap((s) => [
      ...(s.items ?? []),
      ...s.lessons.flatMap((l) => l.steps.flatMap((st) => (st.type === "try" ? [st.item] : []))),
    ]);
    expect(items.length).toBeGreaterThan(1000);
    const odd = items.filter((i) => {
      const r = PAYLOAD_SCHEMAS[i.minigame].safeParse(i.payload);
      return !r.success || JSON.stringify(sortKeys(r.data)) !== JSON.stringify(sortKeys(i.payload));
    });
    expect(odd.map((i) => i.id)).toEqual([]);
  });
});

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, sortKeys(x)]));
  return v;
}

describe("pictures", () => {
  it("only uses pictures that exist in the theme, in banks, lessons and generated math", async () => {
    const { THEME } = await import("../assets/theme");
    const { generateMath } = await import("../subjects/math/generator");
    const assets = new Map<string, string>();
    const walk = (v: unknown, where: string) => {
      if (Array.isArray(v)) v.forEach((x) => walk(x, where));
      else if (v && typeof v === "object")
        for (const [k, x] of Object.entries(v)) {
          if (k === "asset" && typeof x === "string") assets.set(x, where);
          else walk(x, where);
        }
    };
    for (const s of SUBJECTS) {
      for (const i of s.items ?? []) walk(i.payload, i.id);
      for (const l of s.lessons) walk(l.steps, l.id);
      if (s.id === "math")
        for (const k of s.skills)
          for (const tier of k.tiers)
            for (const difficulty of [1, 2, 3, 4, 5] as const)
              for (let seed = 0; seed < 40; seed++) for (const i of generateMath({ skillId: k.id, tier, difficulty, count: 1, seed })) walk(i.payload, i.id);
    }
    expect(assets.size).toBeGreaterThan(200);
    const missing = [...assets].filter(([a]) => !(a in THEME)).map(([a, where]) => `${a} (${where})`);
    expect(missing).toEqual([]);
  });
});

describe("picture choices", () => {
  it("never shows two choices with the same picture (two keys can share an emoji, like bag and backpack)", async () => {
    const { THEME } = await import("../assets/theme");
    const clash: string[] = [];
    for (const s of SUBJECTS)
      for (const i of [...(s.items ?? []), ...s.lessons.flatMap((l) => l.steps.flatMap((st) => (st.type === "try" ? [st.item] : [])))]) {
        const choices = (i.payload as { choices?: { asset?: string; text?: string; count?: number }[] }).choices;
        if (!choices) continue;
        // Chỉ xét thẻ chỉ có hình (không chữ): khác số lượng thì vẫn phân biệt được.
        const looks = choices.filter((c) => c.asset && !c.text).map((c) => `${THEME[c.asset!]?.emoji}×${c.count ?? 1}`);
        if (new Set(looks).size !== looks.length) clash.push(i.id);
      }
    expect(clash).toEqual([]);
  });
});
