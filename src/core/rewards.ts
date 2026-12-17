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
