import type { Difficulty } from "../content/types";

export type SkillProgress = {
  /** 0–100 */
  mastery: number;
  difficulty: Difficulty;
  correctStreak: number;
  wrongStreak: number;
};

export const NEW_SKILL: SkillProgress = {
  mastery: 0,
  difficulty: 1,
  correctStreak: 0,
  wrongStreak: 0,
};

const RAISE_AFTER = 3;
const LOWER_AFTER = 2;

export function updateMastery(mastery: number, correct: boolean): number {
  return Math.round(0.8 * mastery + 0.2 * (correct ? 100 : 0));
}

function clampDifficulty(d: number): Difficulty {
  return Math.min(5, Math.max(1, d)) as Difficulty;
}

/** Ghi nhận kết quả lần trả lời đầu tiên của một câu. */
export function recordFirstTry(p: SkillProgress, correct: boolean): SkillProgress {
  const mastery = updateMastery(p.mastery, correct);
  if (correct) {
    const streak = p.correctStreak + 1;
    if (streak >= RAISE_AFTER) {
      return { mastery, difficulty: clampDifficulty(p.difficulty + 1), correctStreak: 0, wrongStreak: 0 };
    }
    return { mastery, difficulty: p.difficulty, correctStreak: streak, wrongStreak: 0 };
  }
  const streak = p.wrongStreak + 1;
  if (streak >= LOWER_AFTER) {
    return { mastery, difficulty: clampDifficulty(p.difficulty - 1), correctStreak: 0, wrongStreak: 0 };
  }
  return { mastery, difficulty: p.difficulty, correctStreak: 0, wrongStreak: streak };
}
