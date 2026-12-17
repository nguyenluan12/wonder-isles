import { describe, expect, it } from "vitest";
import { NEW_SKILL, recordFirstTry, updateMastery, type SkillProgress } from "./skill";

describe("updateMastery", () => {
  it("moves 20% toward 100 on a correct answer", () => {
    expect(updateMastery(0, true)).toBe(20);
    expect(updateMastery(20, true)).toBe(36);
    expect(updateMastery(36, true)).toBe(49); // 48.8 làm tròn
  });

  it("moves 20% toward 0 on a wrong answer", () => {
    expect(updateMastery(50, false)).toBe(40);
  });
});

describe("recordFirstTry", () => {
  const answer = (p: SkillProgress, results: boolean[]) => results.reduce(recordFirstTry, p);

  it("raises difficulty after 3 correct in a row and resets streaks", () => {
    const p = answer(NEW_SKILL, [true, true, true]);
    expect(p.difficulty).toBe(2);
    expect(p.correctStreak).toBe(0);
  });

  it("does not raise difficulty when the streak is broken", () => {
    expect(answer(NEW_SKILL, [true, true, false, true]).difficulty).toBe(1);
  });

  it("lowers difficulty after 2 wrong in a row", () => {
    const start: SkillProgress = { ...NEW_SKILL, difficulty: 3 };
    expect(answer(start, [false, false]).difficulty).toBe(2);
  });

  it("clamps difficulty between 1 and 5", () => {
    expect(answer(NEW_SKILL, [false, false]).difficulty).toBe(1);
    const top: SkillProgress = { ...NEW_SKILL, difficulty: 5 };
    expect(answer(top, [true, true, true]).difficulty).toBe(5);
  });

  it("updates mastery on every first try", () => {
    expect(answer(NEW_SKILL, [true, false]).mastery).toBe(16); // 0→20→16
  });
});
