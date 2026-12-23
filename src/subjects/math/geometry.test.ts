import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Difficulty, Item, MultipleChoicePayload, NumberInputPayload } from "../../content/types";
import { validateItem } from "../../content/validate";
import { ANGLE_OF_HOUR, generateGeometry, SOLID_OBJECTS, SOLIDS } from "./geometry";

const diffArb = fc.constantFrom<Difficulty>(1, 2, 3, 4, 5);
const gen = (difficulty: Difficulty, seed: number, count = 1) => generateGeometry({ skillId: "math.geometry", tier: "tan", difficulty, count, seed });
const answerText = (item: Item) => {
  const p = item.payload as MultipleChoicePayload;
  return p.choices.find((c) => c.id === p.answerId)!.text;
};

describe("generateGeometry (Bãi Hình Khối — Tán)", () => {
  it("only produces valid items, at every difficulty", () => {
    fc.assert(
      fc.property(diffArb, fc.integer(), (d, seed) => {
        for (const item of gen(d, seed, 4)) {
          const r = validateItem(item);
          expect(r.ok, r.ok ? "" : `${item.id}: ${r.error}`).toBe(true);
          expect(item.skillId).toBe("math.geometry");
        }
      }),
    );
  });

  it("names the solid an everyday object is shaped like", () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const [item] = gen(1, seed);
        const obj = SOLID_OBJECTS.find((o) => item.prompt.toLowerCase().startsWith(o.label));
        if (!obj) return; // câu khác ở cùng độ khó
        expect(answerText(item)).toBe(SOLIDS[obj.solid].name);
      }),
    );
  });

  it("counts faces, corners and edges of a cube or a box correctly", () => {
    const facts: Record<string, number> = { mặt: 6, đỉnh: 8, cạnh: 12 };
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const [item] = gen(3, seed);
        const m = /có mấy (mặt|đỉnh|cạnh)\?$/.exec(item.prompt);
        if (!m) return;
        expect((item.payload as NumberInputPayload).answer).toBe(facts[m[1]!]);
      }),
    );
  });

  it("doubles the radius into the diameter and halves it back, with the classic mix-up tagged", () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const [item] = gen(4, seed);
        const p = item.payload as NumberInputPayload;
        const r = /bán kính (\d+) cm\. Đường kính/.exec(item.prompt);
        const d = /đường kính (\d+) cm\. Bán kính/.exec(item.prompt);
        if (r) expect(p.answer).toBe(2 * Number(r[1]));
        if (d) expect(p.answer * 2).toBe(Number(d[1]));
        if (r || d) expect(p.errorTags?.some((e) => e.tag === "geometry.radius")).toBe(true);
      }),
    );
  });

  it("reads the angle between clock hands", () => {
    expect(ANGLE_OF_HOUR[3]).toBe("right");
    expect(ANGLE_OF_HOUR[9]).toBe("right");
    expect(ANGLE_OF_HOUR[6]).toBe("straight");
    expect(ANGLE_OF_HOUR[1]).toBe("acute");
    expect(ANGLE_OF_HOUR[5]).toBe("obtuse");
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const [item] = gen(5, seed);
        const m = /^Lúc (\d+) giờ/.exec(item.prompt);
        if (!m) return;
        const names = { right: "Góc vuông", acute: "Góc nhọn", obtuse: "Góc tù", straight: "Góc bẹt" };
        expect(answerText(item)).toBe(names[ANGLE_OF_HOUR[Number(m[1])]!]);
        expect((item.payload as MultipleChoicePayload).visuals?.[0]?.asset).toBe(`clock-${m[1]}`);
      }),
    );
  });

  it("is the same for the same seed and varies across seeds", () => {
    expect(gen(2, 9, 6)).toEqual(gen(2, 9, 6));
    expect(new Set(gen(3, 1, 12).map((i) => i.id)).size).toBeGreaterThan(4);
  });
});
