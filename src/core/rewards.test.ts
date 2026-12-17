import { describe, expect, it } from "vitest";
import { companionStage } from "./companion";
import { dateKey, isOverLimit, lastNDays } from "./playtime";
import { challengeStars, lessonReward, PATROL_BONUS, practiceStars, sessionReward, sessionShells, SHELLS_PER_NODE } from "./rewards";
import { tierForAge } from "./tier";

describe("practiceStars", () => {
  it.each([
    [6, 6, 3],
    [5, 6, 2], // 83%
    [4, 6, 1], // 67%
    [9, 10, 3], // đúng 90%
    [7, 10, 2], // đúng 70%
    [0, 0, 1],
  ])("%i/%i first-try correct → %i stars", (correct, total, stars) => {
    expect(practiceStars(correct, total)).toBe(stars);
  });
});

describe("challengeStars", () => {
  it.each([
    [6, 3],
    [7, 3],
    [8, 2],
    [10, 2],
    [11, 1],
    [14, 1],
  ])("%i items used → %i stars", (items, stars) => {
    expect(challengeStars(items)).toBe(stars);
  });
});

describe("sessionShells", () => {
  it("gives 1 per first-try correct plus 5 for completing a node", () => {
    expect(sessionShells(4, true)).toBe(9);
    expect(sessionShells(4, false)).toBe(4);
  });
});

describe("companionStage", () => {
  it.each([
    [0, 1],
    [8, 1],
    [9, 2],
    [23, 2],
    [24, 3],
    [36, 3],
  ])("%i total stars → stage %i", (stars, stage) => {
    expect(companionStage(stars)).toBe(stage);
  });
});

describe("tierForAge", () => {
  it.each([
    [4, "mam"],
    [5, "mam"],
    [6, "choi"],
    [7, "choi"],
    [8, "tan"],
    [11, "tan"],
  ] as const)("age %i → %s", (age, tier) => {
    expect(tierForAge(age)).toBe(tier);
  });
});

describe("playtime", () => {
  it("formats local date keys", () => {
    expect(dateKey(new Date(2026, 0, 5, 23, 59).getTime())).toBe("2026-01-05");
  });

  it("lists the last n days ending today, across month boundaries", () => {
    expect(lastNDays(new Date(2026, 2, 2, 9).getTime(), 3)).toEqual(["2026-02-28", "2026-03-01", "2026-03-02"]);
  });

  it("is never over the limit when there is no limit", () => {
    expect(isOverLimit(99999, null)).toBe(false);
  });

  it("is over the limit once seconds reach limit minutes", () => {
    expect(isOverLimit(1799, 30)).toBe(false);
    expect(isOverLimit(1800, 30)).toBe(true);
  });
});

describe("rewards without replay farming", () => {
  it("pays the lesson bonus only the first time", () => {
    expect(lessonReward(undefined)).toBe(SHELLS_PER_NODE);
    expect(lessonReward({ completed: true, stars: 0 })).toBe(0);
  });

  it("pays the stop bonus on the first finish or when more stars are earned", () => {
    const s = { kind: "practice" as const, firstTryCorrect: 4, itemsUsed: 6, stars: 2 as const };
    expect(sessionReward(s, undefined)).toBe(4 + SHELLS_PER_NODE);
    expect(sessionReward(s, { completed: true, stars: 2 })).toBe(4);
    expect(sessionReward(s, { completed: true, stars: 1 })).toBe(4 + SHELLS_PER_NODE);
  });

  it("adds a review bonus to a patrol and nothing for an empty session", () => {
    expect(sessionReward({ kind: "patrol", firstTryCorrect: 3, itemsUsed: 5, stars: 0 }, undefined)).toBe(3 + PATROL_BONUS);
    expect(sessionReward({ kind: "practice", firstTryCorrect: 0, itemsUsed: 0, stars: 0 }, undefined)).toBe(0);
  });
});
