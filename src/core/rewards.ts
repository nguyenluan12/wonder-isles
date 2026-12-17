export type Stars = 0 | 1 | 2 | 3;

export const SHELLS_PER_NODE = 5;

export function practiceStars(firstTryCorrect: number, total: number): 1 | 2 | 3 {
  if (total === 0) return 1;
  const ratio = firstTryCorrect / total;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.7) return 2;
  return 1;
}

export function challengeStars(itemsUsed: number): 1 | 2 | 3 {
  if (itemsUsed <= 7) return 3;
  if (itemsUsed <= 10) return 2;
  return 1;
}

export function sessionShells(firstTryCorrect: number, completesNode: boolean): number {
  return firstTryCorrect + (completesNode ? SHELLS_PER_NODE : 0);
}

/** Thưởng ôn tập cho một lượt tuần tra (khuyến khích ôn đúng lúc). */
export const PATROL_BONUS = 3;

type PrevNode = { completed: boolean; stars: number } | undefined;

/** Thưởng chặng Khám phá: chỉ lần đầu hoàn thành (chơi lại không "cày" được vỏ). */
export function lessonReward(prev: PrevNode): number {
  return prev?.completed ? 0 : SHELLS_PER_NODE;
}

/**
 * Vỏ thật sự nhận khi kết thúc lượt: +1 mỗi câu đúng lần đầu; thưởng chặng chỉ khi lần đầu hoàn thành
 * hoặc đạt thêm sao; tuần tra có thưởng ôn tập.
 */
export function sessionReward(
  s: { kind: "practice" | "challenge" | "patrol"; firstTryCorrect: number; itemsUsed: number; stars: number },
  prev: PrevNode,
): number {
  if (s.itemsUsed === 0) return 0;
  if (s.kind === "patrol") return s.firstTryCorrect + PATROL_BONUS;
  const bonus = !prev?.completed || s.stars > prev.stars ? SHELLS_PER_NODE : 0;
  return s.firstTryCorrect + bonus;
}
