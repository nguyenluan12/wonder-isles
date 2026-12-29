/** Cân đĩa: tính toán dùng chung cho schema, trò chơi và bộ sinh. */

/** Các tổng làm được từ một nhóm quả cân (mỗi quả dùng một lần). */
export function reachableMasses(weights: readonly number[]): Set<number> {
  let sums = new Set([0]);
  for (const w of weights) sums = new Set([...sums, ...[...sums].map((s) => s + w)]);
  return sums;
}

/** Một nhóm quả cân ít quả nhất cân đúng `mass` (chỉ số trong `weights`), hoặc null. */
export function balanceSet(weights: readonly number[], mass: number): number[] | null {
  const best = new Map<number, number[]>([[0, []]]);
  weights.forEach((w, i) => {
    for (const [sum, set] of [...best]) {
      const next = sum + w;
      if (next > mass) continue;
      const prev = best.get(next);
      if (!prev || prev.length > set.length + 1) best.set(next, [...set, i]);
    }
  });
  return best.get(mass) ?? null;
}

/** 1300 g → "1 kg 300 g"; 2000 g → "2 kg"; dưới 1000 g giữ "g". */
export function gramsLabel(g: number): string {
  const kg = Math.floor(g / 1000);
  const rest = g % 1000;
  if (kg === 0) return `${g} g`;
  return rest === 0 ? `${kg} kg` : `${kg} kg ${rest} g`;
}
