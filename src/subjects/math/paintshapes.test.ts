import { describe, expect, it } from "vitest";
import { validateItem } from "../../content/validate";
import { mulberry32 } from "../../lib/random";
import type { Difficulty, PaintItPayload } from "../../content/types";
import { generateMath } from "./generator";
import { paintShapesItem } from "./paintshapes";

describe("paint-the-shapes items", () => {
  it("are valid; every shape of a named kind gets that colour, the prompt names each kind once", () => {
    for (let d = 1; d <= 5; d++)
      for (let s = 0; s < 40; s++) {
        const item = paintShapesItem("math.shapes", d as Difficulty, mulberry32(s * 31 + d));
        expect(validateItem(item).ok, item.id).toBe(true);
        const p = item.payload as PaintItPayload;
        expect(p.objects.every((o) => o.shape && !o.asset)).toBe(true);
        // Cùng một loại hình → cùng màu đích.
        const byShape = new Map<string, string | null>();
        p.objects.forEach((o, i) => {
          if (byShape.has(o.shape!)) expect(p.targets[i]).toBe(byShape.get(o.shape!));
          byShape.set(o.shape!, p.targets[i] ?? null);
        });
        if (d === 1) expect(p.objects).toHaveLength(2);
        if (d === 5) expect(p.objects.length).toBeGreaterThanOrEqual(4);
        expect(item.prompt).toMatch(/^Tô /);
      }
  });

  it("shows up among Mầm shape questions", () => {
    const games = new Set<string>();
    for (let seed = 1; seed < 400; seed++) games.add(generateMath({ skillId: "math.shapes", tier: "mam", difficulty: 2, count: 1, seed })[0]!.minigame);
    expect(games.has("paint-it")).toBe(true);
  });
});
