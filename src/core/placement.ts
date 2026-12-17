import { TIERS, type Tier } from "../content/types";

/** Số câu của bài "Kiểm tra hành trang". */
export const PLACEMENT_LENGTH = 5;

/** Xếp dải theo kết quả: ≥ 80% lên một dải, < 40% xuống một dải, còn lại giữ dải theo tuổi. */
export function placementTier(ageTier: Tier, correct: number, total: number): Tier {
  if (total === 0) return ageTier;
  const idx = TIERS.indexOf(ageTier);
  const ratio = correct / total;
  if (ratio >= 0.8 && idx < TIERS.length - 1) return TIERS[idx + 1];
  if (ratio < 0.4 && idx > 0) return TIERS[idx - 1];
  return ageTier;
}
