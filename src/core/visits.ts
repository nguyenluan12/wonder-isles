/**
 * Hộ Vệ đã chinh phục ghé thăm khu nhà và đố một câu ôn bài (học tự nhiên trong lúc chơi nhà).
 * Thưởng +1 vỏ mỗi câu đúng, tối đa VISIT_REWARDS_PER_DAY câu/ngày; id khoản thu cố định theo ngày
 * nên chơi trên nhiều máy vẫn không vượt giới hạn sau khi gộp.
 */
import { earn, type Ledger } from "./wallet";

export const VISIT_REWARDS_PER_DAY = 3;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Hộ Vệ ghé thăm hôm nay (cố định trong ngày), chọn trong các vùng đã chinh phục. */
export function visitorFor(conquered: readonly string[], day: string): string | null {
  if (conquered.length === 0) return null;
  const sorted = [...conquered].sort();
  return sorted[hash(day) % sorted.length];
}

export function visitRewardsToday(ledger: Ledger, day: string): number {
  const prefix = `visit:${day}:`;
  return Object.keys(ledger.earned).filter((k) => k.startsWith(prefix)).length;
}

export function rewardVisit(ledger: Ledger, day: string, at: number): { ledger: Ledger; paid: boolean } {
  const n = visitRewardsToday(ledger, day);
  if (n >= VISIT_REWARDS_PER_DAY) return { ledger, paid: false };
  return { ledger: earn(ledger, `visit:${day}:${n + 1}`, 1, "visit", at), paid: true };
}
