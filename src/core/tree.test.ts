import { describe, expect, it } from "vitest";
import { bloomCount, harvest, ripeFruits, treeStage, MAX_FRUITS } from "./tree";
import { balance, earn, EMPTY_LEDGER } from "./wallet";

describe("knowledge tree", () => {
  it("grows with stars and blooms per mastered skill", () => {
    expect(treeStage(0)).toBe(1);
    expect(treeStage(15)).toBe(3);
    expect(treeStage(500)).toBe(5);
    expect(bloomCount({ a: { mastery: 85 }, b: { mastery: 79 }, c: { mastery: 80 } })).toBe(2);
  });

  it("ripens one fruit per learning session (newest three) and harvests each once", () => {
    let l = EMPTY_LEDGER;
    for (let i = 1; i <= 5; i++) l = earn(l, `session:s${i}`, 4, "session", i);
    l = earn(l, "legacy", 50, "legacy", 0);
    l = earn(l, "visit:d:1", 1, "visit", 9);
    const ripe = ripeFruits(l);
    expect(ripe).toEqual(["session:s5", "session:s4", "session:s3"]);
    expect(ripe.length).toBe(MAX_FRUITS);
    const after = harvest(l, "session:s5", 10);
    expect(balance(after) - balance(l)).toBe(2);
    expect(harvest(after, "session:s5", 11)).toBe(after);
    expect(ripeFruits(after)).toEqual(["session:s4", "session:s3"]);
    expect(harvest(l, "legacy", 1)).toBe(l);
  });
});
