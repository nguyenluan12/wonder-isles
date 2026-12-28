import type { Difficulty, Item, Tier } from "../../content/types";
import { pick, randInt, type Rng } from "../../lib/random";

/** Phần câu So sánh số của Chồi/Tán (khi xin 1 câu) là "Tia số". */
export const NUMBERLINE_SHARE = 0.25;

type Line = { min: number; max: number; step: number; labelEvery: number };

/** Tia số theo dải và mức: Chồi từ 0–10 tới 0–100 (bước 10); Tán tới hàng trăm, hàng nghìn và tia không bắt đầu từ 0. */
function lineFor(tier: Tier, d: Difficulty, rng: Rng): Line {
  if (tier === "choi") {
    if (d <= 2) return { min: 0, max: 10, step: 1, labelEvery: 5 };
    if (d === 3) return { min: 0, max: 20, step: 1, labelEvery: 5 };
    return pick(rng, [
      { min: 0, max: 100, step: 10, labelEvery: 50 },
      { min: 0, max: 20, step: 2, labelEvery: 10 },
    ]);
  }
  if (d <= 2) return pick(rng, [{ min: 0, max: 100, step: 10, labelEvery: 50 }, { min: 0, max: 50, step: 5, labelEvery: 25 }]);
  if (d === 3) return { min: 0, max: 1000, step: 100, labelEvery: 500 };
  const start = randInt(rng, 1, 8) * 100;
  return pick(rng, [
    { min: start, max: start + 100, step: 10, labelEvery: 50 },
    { min: 0, max: 10000, step: 1000, labelEvery: 5000 },
  ]);
}

export function numberLineItem(skillId: string, tier: Tier, d: Difficulty, rng: Rng): Item {
  const line = lineFor(tier, d, rng);
  const inner = Array.from({ length: (line.max - line.min) / line.step - 1 }, (_, k) => line.min + (k + 1) * line.step).filter((v) => v % line.labelEvery !== 0);
  const target = pick(rng, inner);
  const near = Math.round(target / line.labelEvery) * line.labelEvery;
  const k = Math.abs(target - near) / line.step;
  const dir = target > near ? "sang phải" : "sang trái";
  return {
    id: `${skillId}:${tier}:line:${line.min}-${line.max}-${line.step}:${target}`,
    skillId,
    tier,
    difficulty: d,
    minigame: "number-line",
    prompt: `Số ${target} nằm ở vạch nào trên tia số? Chạm vào vạch đó nhé!`,
    promptLang: "vi-VN",
    hints: [
      "Tìm một số đã ghi sẵn ở gần, rồi đếm từng vạch.",
      `Mỗi vạch hơn vạch bên trái ${line.step}.`,
      `Từ ${near} đếm ${dir} ${k} vạch là tới ${target}.`,
    ],
    payload: { ...line, target },
  };
}
