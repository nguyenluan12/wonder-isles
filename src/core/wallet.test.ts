import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { balance, countOwned, earn, EMPTY_LEDGER, mergeLedger, spend, type Ledger } from "./wallet";

describe("wallet ledger", () => {
  it("adds earnings and subtracts purchases", () => {
    let l = earn(EMPTY_LEDGER, "e1", 10, "session", 1);
    l = earn(l, "e2", 5, "lesson", 2);
    const r = spend(l, "b1", "home:sofa", 12, 3);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(balance(r.ledger)).toBe(3);
      expect(countOwned(r.ledger, "home:sofa")).toBe(1);
    }
  });

  it("records each earning once and ignores empty amounts", () => {
    let l = earn(EMPTY_LEDGER, "e1", 10, "session", 1);
    l = earn(l, "e1", 10, "session", 1);
    l = earn(l, "e2", 0, "session", 1);
    expect(balance(l)).toBe(10);
    expect(Object.keys(l.earned)).toEqual(["e1"]);
  });

  it("refuses a purchase it cannot afford", () => {
    expect(spend(earn(EMPTY_LEDGER, "e", 4, "x", 0), "b", "acc:no", 10, 1)).toEqual({ ok: false, error: "not-enough-shells" });
  });

  it("keeps the larger amount when two devices recorded the same earning differently", () => {
    const a: Ledger = { earned: { legacy: { amount: 100, reason: "legacy", at: 0 } }, spent: {} };
    const b: Ledger = { earned: { legacy: { amount: 50, reason: "legacy", at: 0 } }, spent: {} };
    expect(balance(mergeLedger(a, b))).toBe(100);
    expect(balance(mergeLedger(b, a))).toBe(100);
  });

  const ledgerArb: fc.Arbitrary<Ledger> = fc.record({
    earned: fc.dictionary(fc.constantFrom("a", "b", "c", "d"), fc.record({ amount: fc.integer({ min: 1, max: 20 }), reason: fc.constant("x"), at: fc.nat(9) })),
    spent: fc.dictionary(fc.constantFrom("p", "q"), fc.record({ item: fc.constantFrom("home:a", "acc:b"), price: fc.integer({ min: 0, max: 5 }), at: fc.nat(9) })),
  });

  it("merges two devices without losing earnings or purchases (commutative, idempotent)", () => {
    fc.assert(
      fc.property(ledgerArb, ledgerArb, (a, b) => {
        const ab = mergeLedger(a, b);
        expect(mergeLedger(b, a)).toEqual(ab);
        expect(mergeLedger(ab, ab)).toEqual(ab);
        for (const id of [...Object.keys(a.earned), ...Object.keys(b.earned)]) expect(ab.earned[id]).toBeDefined();
        for (const id of [...Object.keys(a.spent), ...Object.keys(b.spent)]) expect(ab.spent[id]).toBeDefined();
      }),
    );
  });
});
