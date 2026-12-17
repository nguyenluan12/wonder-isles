import { describe, expect, it } from "vitest";
import { rewardVisit, visitorFor, visitRewardsToday, VISIT_REWARDS_PER_DAY } from "./visits";
import { balance, EMPTY_LEDGER } from "./wallet";

describe("guardian visits", () => {
  it("picks a conquered guardian, the same one all day", () => {
    expect(visitorFor([], "2026-12-18")).toBeNull();
    const a = visitorFor(["r1", "r2", "r3"], "2026-12-18");
    expect(["r1", "r2", "r3"]).toContain(a);
    expect(visitorFor(["r1", "r2", "r3"], "2026-12-18")).toBe(a);
  });

  it("pays one shell per correct answer, at most three a day", () => {
    let l = EMPTY_LEDGER;
    for (let i = 0; i < VISIT_REWARDS_PER_DAY; i++) {
      const r = rewardVisit(l, "2026-12-18", i);
      expect(r.paid).toBe(true);
      l = r.ledger;
    }
    expect(rewardVisit(l, "2026-12-18", 9).paid).toBe(false);
    expect(visitRewardsToday(l, "2026-12-18")).toBe(3);
    expect(rewardVisit(l, "2026-12-19", 9).paid).toBe(true);
    expect(balance(l)).toBe(3);
  });
});
