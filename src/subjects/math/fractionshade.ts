import type { Difficulty, Item } from "../../content/types";
import { pick, randInt, type Rng } from "../../lib/random";

/** Phần câu Phân số của Tán (khi xin 1 câu) là "Tô phân số". */
export const SHADE_SHARE = 0.3;

/**
 * Tô phân số: mức 1 một phần mấy (1/2…1/4), mức 2–3 phân số bất kì mẫu tới 6 rồi 8 (hình chia đúng mẫu số),
 * mức 4–5 phân số bằng nhau — hình chia gấp 2 (rồi 2–3) lần mẫu số, tối đa 12 phần.
 */
export function fractionShadeItem(skillId: string, d: Difficulty, rng: Rng): Item {
  const den = d === 1 ? randInt(rng, 2, 4) : d === 2 ? randInt(rng, 2, 6) : d === 3 ? randInt(rng, 3, 8) : randInt(rng, 2, d === 4 ? 6 : 4);
  const num = d === 1 ? 1 : randInt(rng, 1, den - 1);
  const times = d <= 3 ? 1 : d === 4 ? 2 : pick(rng, den <= 4 ? [2, 3] : [2]);
  const parts = Math.min(12, den * times);
  const shape = parts > 8 ? "bar" : pick(rng, ["circle", "bar"] as const);
  const need = (num * parts) / den;
  const what = shape === "circle" ? "cái bánh" : "băng giấy";
  return {
    id: `${skillId}:tan:shade:${num}/${den}:${parts}:${shape}`,
    skillId,
    tier: "tan",
    difficulty: d,
    minigame: "fraction-shade",
    prompt: `Tô màu ${num}/${den} ${what} nhé! Chạm vào từng phần để tô, rồi bấm Xong.`,
    promptLang: "vi-VN",
    hints: [
      "Mẫu số (số dưới) cho biết cả hình chia thành mấy phần bằng nhau; tử số (số trên) là số phần lấy ra.",
      parts === den ? `Hình có ${den} phần bằng nhau — tô ${num} phần.` : `Hình có ${parts} phần nhỏ: mỗi phần 1/${den} gồm ${parts / den} phần nhỏ.`,
      `Tô đúng ${need} phần rồi bấm Xong.`,
    ],
    payload: { parts, num, den, shape },
  };
}
