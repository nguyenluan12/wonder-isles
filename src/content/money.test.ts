import { describe, expect, it } from "vitest";
import { moneyText, payWith, sheetNotes } from "./money";

describe("Vietnamese money", () => {
  it("writes amounts with dots between thousands", () => {
    expect(moneyText(7000)).toBe("7.000 đồng");
    expect(moneyText(125500)).toBe("125.500 đồng");
  });

  it("pays an exact price with the fewest notes, or says it cannot", () => {
    expect(payWith(7000, [1000, 2000, 5000, 10000])).toEqual([5000, 2000]);
    expect(payWith(4000, [1000, 2000, 5000])).toEqual([2000, 2000]);
    expect(payWith(7000, [5000, 10000])).toBeNull();
    expect(payWith(7300, [1000, 2000])).toBeNull();
  });

  it("prints each note of the wallet at least twice, and as often as the exact payment needs", () => {
    expect(sheetNotes(7000, [10000, 1000, 5000, 2000])).toEqual([1000, 1000, 2000, 2000, 5000, 5000, 10000, 10000]);
    const notes = sheetNotes(190000, [1000, 2000, 5000, 10000, 50000, 100000]);
    expect(notes.filter((v) => v === 10000)).toHaveLength(4);
    expect(notes.filter((v) => v === 1000)).toHaveLength(2);
  });
});
