import { balanceSet, gramsLabel } from "../../content/balance";
import type { Difficulty, Item, Tier } from "../../content/types";
import { pick, randInt, shuffle, type Rng } from "../../lib/random";

/** Phần câu Đo lường (Chồi, Tán; khi xin 1 câu) là "Cân đĩa". */
export const BALANCE_SHARE = 0.25;

/** Khay quả cân theo dải và mức: Chồi theo kg, Tán theo g. */
const TRAYS: Record<"choi" | "tan", number[][]> = {
  choi: [[1, 2, 5], [1, 2, 2, 5], [1, 2, 2, 5, 10], [1, 2, 2, 5, 5, 10], [1, 1, 2, 2, 5, 10, 10]],
  tan: [[100, 200, 500], [100, 200, 200, 500], [100, 200, 200, 500, 1000], [100, 200, 200, 500, 1000, 1000], [50, 100, 200, 200, 500, 1000, 1000]],
};

/** Vật cân được với khoảng khối lượng hợp lí (kg cho Chồi, g cho Tán). */
const THINGS: Record<"choi" | "tan", { asset: string; name: string; lo: number; hi: number }[]> = {
  choi: [
    { asset: "chicken", name: "con gà", lo: 1, hi: 4 },
    { asset: "watermelon", name: "quả dưa hấu", lo: 2, hi: 8 },
    { asset: "cat", name: "con mèo", lo: 2, hi: 6 },
    { asset: "backpack", name: "chiếc cặp sách", lo: 2, hi: 7 },
    { asset: "dog", name: "con chó", lo: 5, hi: 20 },
  ],
  tan: [
    { asset: "apple", name: "quả táo", lo: 100, hi: 300 },
    { asset: "orange", name: "quả cam", lo: 100, hi: 400 },
    { asset: "bread", name: "ổ bánh mì", lo: 100, hi: 500 },
    { asset: "teddy", name: "con gấu bông", lo: 200, hi: 900 },
    { asset: "book", name: "quyển sách", lo: 200, hi: 1500 },
    { asset: "pineapple", name: "quả dứa", lo: 700, hi: 2000 },
    { asset: "watermelon", name: "quả dưa hấu", lo: 1000, hi: 3000 },
  ],
};

/**
 * Cân đĩa: khối lượng vật là tổng của 1–2 quả cân (mức 1) hoặc 2–3 quả (từ mức 2, và không trùng một quả nào — phải ghép).
 * Tán từ mức 4: vật từ 1000 g ghi "1 kg 300 g" — phải đổi ra gam.
 */
export function balanceItem(skillId: string, tier: Tier, d: Difficulty, rng: Rng): Item {
  const band = tier === "tan" ? "tan" : "choi";
  const unit = band === "tan" ? "g" : "kg";
  const weights = shuffle(rng, [...TRAYS[band][d - 1]!]);
  let mass = 0;
  for (let tries = 0; tries < 100; tries++) {
    const k = d === 1 ? randInt(rng, 1, 2) : randInt(rng, 2, 3);
    const m = shuffle(rng, weights).slice(0, k).reduce((s, w) => s + w, 0);
    if (d >= 2 && weights.includes(m)) continue;
    if (!THINGS[band].some((t) => t.lo <= m && m <= t.hi)) continue;
    mass = m;
    break;
  }
  if (mass === 0) mass = weights[0]! + weights[1]!;
  const fits = THINGS[band].filter((t) => t.lo <= mass && mass <= t.hi);
  const thing = fits.length > 0 ? pick(rng, fits) : THINGS[band].at(-1)!;
  const label = band === "tan" && d >= 4 && mass >= 1000 ? gramsLabel(mass) : undefined;
  const shown = label ?? `${mass} ${unit}`;
  const set = (balanceSet(weights, mass) ?? []).map((i) => weights[i]!).sort((a, b) => b - a);
  return {
    id: `${skillId}:${tier}:balance:${thing.asset}:${mass}:${weights.join("-")}`,
    skillId,
    tier,
    difficulty: d,
    minigame: "balance-scale",
    prompt: `${thing.name[0]!.toUpperCase()}${thing.name.slice(1)} nặng ${shown}. Đặt quả cân lên đĩa bên phải cho cân thăng bằng, rồi bấm "Thả cân".`,
    promptLang: "vi-VN",
    hints: [
      "Cộng khối lượng các quả cân trên đĩa sao cho bằng khối lượng của vật.",
      label ? `1 kg = 1000 g, nên ${label} = ${mass} g.` : `Thử quả cân nặng nhất mà không quá ${mass} ${unit} trước.`,
      `Đặt ${set.map((w) => `${w} ${unit}`).join(" + ")} = ${mass} ${unit}.`,
    ],
    payload: { object: { asset: thing.asset, name: thing.name, mass }, unit, weights, ...(label ? { label } : {}) },
  };
}
