import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkoutQuestion } from "./checkout";

describe("checkout maths", () => {
  it("asks older children how many shells are left, with three distinct non-negative choices", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 100 }), fc.integer({ min: 0, max: 100 }), fc.nat(), (price, extra, seed) => {
        const q = checkoutQuestion("choi", price + extra, price, seed);
        if (price + extra > 100) {
          expect(q).toBeNull();
          return;
        }
        expect(q).not.toBeNull();
        expect(q!.answer).toBe(extra);
        expect(new Set(q!.choices).size).toBe(3);
        expect(q!.choices).toContain(extra);
        expect(q!.choices.every((c) => c >= 0)).toBe(true);
      }),
    );
  });

  it("does not ask the youngest children or for free items, and allows bigger numbers for tan", () => {
    expect(checkoutQuestion("mam", 20, 5, 1)).toBeNull();
    expect(checkoutQuestion("choi", 20, 0, 1)).toBeNull();
    expect(checkoutQuestion("tan", 650, 80, 1)?.answer).toBe(570);
  });
});
