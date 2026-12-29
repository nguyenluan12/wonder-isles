import type { Difficulty, Item, Tier } from "../../content/types";
import { pick, randInt, type Rng } from "../../lib/random";

/** Phần câu Phép chia của Chồi/Tán (khi xin 1 câu) là "Chia đều". */
export const SHARE_SHARE = 0.2;

const THINGS = [
  { asset: "candy", name: "cái kẹo" },
  { asset: "cookie", name: "cái bánh quy" },
  { asset: "strawberry", name: "quả dâu" },
  { asset: "apple", name: "quả táo" },
] as const;

/**
 * Chồi: 2–4 bạn, mỗi bạn 1–3 (mức 1–2) rồi tới 5, chia hết. Tán: 3–6 bạn, mỗi bạn 2–5; từ mức 3 có câu còn dư
 * (phần dư để lại trong bát).
 */
export function shareItem(skillId: string, tier: Tier, d: Difficulty, rng: Rng): Item {
  const thing = pick(rng, THINGS);
  const groups = tier === "choi" ? randInt(rng, 2, d <= 2 ? 3 : 4) : randInt(rng, 3, 6);
  const each = tier === "choi" ? randInt(rng, 1, d <= 2 ? 3 : 5) : randInt(rng, 2, 5);
  const extra = tier === "tan" && d >= 3 && rng() < 0.5 ? randInt(rng, 1, groups - 1) : 0;
  const total = Math.min(30, groups * each + extra);
  const rest = total % groups;
  const remainder = rest > 0;
  return {
    id: `${skillId}:${tier}:share:${total}:${groups}:${thing.asset}`,
    skillId,
    tier,
    difficulty: d,
    minigame: "share-equal",
    prompt: `Chia đều ${total} ${thing.name} cho ${groups} bạn nhé! Chạm vào đĩa của từng bạn để chia${remainder ? ", phần không chia đều được thì để lại trong bát" : ""}, xong thì bấm Xong.`,
    promptLang: "vi-VN",
    hints: [
      "Chia lần lượt: mỗi bạn một cái, rồi lại mỗi bạn một cái…",
      remainder ? "Khi trong bát còn ít hơn số bạn thì dừng lại." : "Chia tới khi bát hết.",
      `${total} : ${groups} = ${Math.floor(total / groups)}${remainder ? ` (dư ${rest})` : ""} — mỗi bạn ${Math.floor(total / groups)} ${thing.name}.`,
    ],
    payload: { thing: { ...thing }, total, groups, ...(remainder ? { remainder: true } : {}) },
  };
}
