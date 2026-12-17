/**
 * "Tính giúp thú": khi mua đồ, thú hỏi "mua xong còn bao nhiêu vỏ?" (phép trừ có ngữ cảnh thật).
 * Chỉ cho Chồi/Tán, trong phạm vi số hợp tuổi; trả lời sai hay bỏ qua vẫn mua bình thường.
 */
import type { Tier } from "../content/types";
import { mulberry32 } from "../lib/random";

export type CheckoutQuestion = { have: number; price: number; answer: number; choices: number[] };

const LIMIT: Record<Tier, number> = { mam: 0, choi: 100, tan: 1000 };

export function checkoutQuestion(tier: Tier, have: number, price: number, seed: number): CheckoutQuestion | null {
  if (price <= 0 || have < price || have > LIMIT[tier]) return null;
  const answer = have - price;
  const rng = mulberry32(seed);
  const steps = answer >= 20 ? [10, 1, 2] : [1, 2, 3];
  const choices = new Set([answer]);
  for (let i = 0; choices.size < 3 && i < 20; i++) {
    const step = steps[i % steps.length] * (i < 3 ? 1 : Math.ceil(i / 3));
    const wrong = answer + (rng() < 0.5 ? -step : step);
    if (wrong >= 0) choices.add(wrong);
  }
  const list = [...choices];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return { have, price, answer, choices: list };
}
