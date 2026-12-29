import { describe, expect, it } from "vitest";
import { SUBJECTS } from "../content/registry";
import type { Difficulty, Item } from "../content/types";
import vi from "./vi.adult.json";

/** Thẻ lỗi do chính plugin gửi (không nằm trong nội dung). */
const PLUGIN_TAGS = ["match.wrong", "order.wrong", "sort.wrong", "count.sequence", "count.skip", "count.only-one-group", "pick.missed", "balance.too-little", "balance.too-much", "fraction.shade", "fraction.equivalent", "spell.letter", "numberline.off-by-one", "numberline.place", "path.road", "path.hazard", "chart.tens", "chart.ones", "chart.place", "chart.skip", "body.part", "place.wrong", "tone.mark", "tone.hoi-nga", "graph.count", "area.shape", "area.count", "area.perimeter", "shadow.side", "shadow.length", "map.opposite", "map.direction", "map.walk", "calendar.off-by-one", "calendar.weekday", "calendar.direction", "calendar.shift", "calendar.nth", "share.unequal", "share.leftover", "size.order", "spot.miss", "code.wall", "code.miss", "search.miss", "frame.count", "grid.copy", "grid.mirror", "punct.miss", "absorb.guess", "clap.count", "paint.color"];

function tagsOf(item: Item): string[] {
  const p = item.payload as { misconceptionTag?: string; choices?: { errorTag?: string }[]; items?: { errorTag?: string }[]; cards?: { errorTag?: string }[] };
  return [p.misconceptionTag, ...(p.choices ?? []).map((c) => c.errorTag), ...(p.items ?? []).map((c) => c.errorTag), ...(p.cards ?? []).map((c) => c.errorTag)].filter((t): t is string => !!t);
}

describe("error tag labels", () => {
  it("every error tag a child can hit has a Vietnamese label for the grown-ups' report", () => {
    const tags = new Set(PLUGIN_TAGS);
    for (const s of SUBJECTS) {
      const items = [...(s.items ?? []), ...s.lessons.flatMap((l) => l.steps.flatMap((st) => (st.type === "try" ? [st.item] : [])))];
      if (s.generate) {
        for (const skill of s.skills)
          for (const tier of skill.tiers)
            for (const d of [1, 2, 3, 4, 5] as Difficulty[])
              for (let seed = 0; seed < 40; seed++) items.push(...s.generate({ skillId: skill.id, tier, difficulty: d, count: seed % 2 ? 1 : 2, seed }));
      }
      for (const item of items) for (const t of tagsOf(item)) tags.add(t);
    }
    expect(tags.size).toBeGreaterThan(20);
    const labels = (vi as { errorTags: Record<string, string> }).errorTags;
    const missing = [...tags].filter((t) => !labels[t.replaceAll(".", "_")]);
    expect(missing).toEqual([]);
  });
});
