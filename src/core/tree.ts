/**
 * Cây Tri Thức trong vườn: lớn theo sao, nở hoa theo kỹ năng thành thạo, ra quả sau mỗi lượt học.
 * Không lớn theo giờ thực và không bao giờ héo (không phạt khi bé nghỉ chơi).
 * Quả gắn với khoản thu của lượt học (`session:*`, `lesson:*`, `patrol` …) → hái = khoản thu `fruit:<id>`,
 * nên gộp nhiều máy không hái trùng.
 */
import { earn, type Ledger } from "./wallet";

export const FRUIT_SHELLS = 2;
export const MAX_FRUITS = 3;
const STAGE_STARS = [0, 3, 15, 40, 75];
const LEARNING = new Set(["session", "lesson", "patrol"]);

export type TreeStage = 1 | 2 | 3 | 4 | 5;

export function treeStage(stars: number): TreeStage {
  let stage = 1;
  STAGE_STARS.forEach((need, i) => {
    if (stars >= need) stage = i + 1;
  });
  return stage as TreeStage;
}

export function bloomCount(skills: Record<string, { mastery: number }>): number {
  return Object.values(skills).filter((s) => s.mastery >= 80).length;
}

/** Quả đang chín: lượt học mới nhất (tối đa MAX_FRUITS) chưa được hái. */
export function ripeFruits(ledger: Ledger): string[] {
  return Object.entries(ledger.earned)
    .filter(([, e]) => LEARNING.has(e.reason))
    .sort(([a, x], [b, y]) => y.at - x.at || (a < b ? 1 : -1))
    .slice(0, MAX_FRUITS)
    .map(([id]) => id)
    .filter((id) => !ledger.earned[`fruit:${id}`]);
}

export function harvest(ledger: Ledger, sessionId: string, at: number): Ledger {
  const source = ledger.earned[sessionId];
  if (!source || !LEARNING.has(source.reason)) return ledger;
  return earn(ledger, `fruit:${sessionId}`, FRUIT_SHELLS, "fruit", at);
}
