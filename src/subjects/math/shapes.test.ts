import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Difficulty, MultipleChoicePayload, NumberInputPayload, SortBinsPayload } from "../../content/types";
import { validateItem } from "../../content/validate";
import { generateShapes, SHAPE_OBJECTS, SHAPES } from "./shapes";

const tierArb = fc.constantFrom<"mam" | "choi">("mam", "choi");
const diffArb = fc.constantFrom<Difficulty>(1, 2, 3, 4, 5);

describe("generateShapes", () => {
  it("only produces valid items", () => {
    fc.assert(
      fc.property(tierArb, diffArb, fc.integer(), (tier, difficulty, seed) => {
        const [item] = generateShapes({ skillId: "math.shapes", tier, difficulty, count: 1, seed });
        const r = validateItem(item);
        expect(r.ok, r.ok ? "" : r.error).toBe(true);
      }),
    );
  });

  it("asks for a named shape among pictures for Mầm at difficulty 1", () => {
    const [item] = generateShapes({ skillId: "math.shapes", tier: "mam", difficulty: 1, count: 1, seed: 3 });
    const p = item.payload as MultipleChoicePayload;
    const shape = SHAPES.find((s) => item.prompt.includes(s.name))!;
    expect(p.answerId).toBe(shape.id);
    expect(p.choices.every((c) => c.asset)).toBe(true);
  });

  it("matches everyday objects to their shape", () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const [item] = generateShapes({ skillId: "math.shapes", tier: "mam", difficulty: 3, count: 1, seed });
        const p = item.payload as MultipleChoicePayload;
        const target = SHAPES.find((s) => item.prompt.includes(s.name))!;
        expect(SHAPE_OBJECTS.find((o) => o.asset === p.answerId)?.shape).toBe(target.id);
      }),
    );
  });

  it("sorts objects into shape bins at difficulty 5", () => {
    const [item] = generateShapes({ skillId: "math.shapes", tier: "choi", difficulty: 5, count: 1, seed: 8 });
    const p = item.payload as SortBinsPayload;
    expect(item.minigame).toBe("sort-bins");
    for (const it of p.items) expect(SHAPE_OBJECTS.find((o) => o.asset === it.card.asset)?.shape).toBe(it.bin);
  });

  it("counts one shape among others for Chồi at difficulty 4", () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const [item] = generateShapes({ skillId: "math.shapes", tier: "choi", difficulty: 4, count: 1, seed });
        const p = item.payload as NumberInputPayload;
        const target = SHAPES.find((s) => item.prompt.includes(s.name))!;
        const count = p.visuals!.filter((v) => v.asset === target.asset).reduce((n, v) => n + v.count, 0);
        expect(p.answer).toBe(count);
      }),
    );
  });

  it("refuses Tán", () => {
    expect(() => generateShapes({ skillId: "math.shapes", tier: "tan", difficulty: 1, count: 1, seed: 1 })).toThrow();
  });
});
