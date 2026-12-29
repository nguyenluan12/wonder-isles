import type { Difficulty, Item, Tier } from "../../content/types";
import { pick, randInt, type Rng } from "../../lib/random";

/** Phần câu Cộng/Trừ của Mầm/Chồi (khi xin 1 câu) là "Khung mười". */
export const TEN_SHARE = 0.2;

const THINGS = [
  { asset: "apple", name: "quả táo" },
  { asset: "star", name: "ngôi sao" },
  { asset: "ball", name: "quả bóng" },
  { asset: "fish", name: "con cá" },
  { asset: "duck", name: "con vịt" },
];

/**
 * Khung mười. Mầm: mức 1–2 đặt n chấm/hình vào khung trống (≤ 5, rồi ≤ 10); từ mức 3 khung có sẵn a, thêm b (tổng ≤ 10).
 * Chồi: mức 1–2 "thêm cho đủ 10"; từ mức 3 hai khung, a + b vượt 10 — lấp đầy khung đầu rồi sang khung sau.
 */
export function tenFrameItem(skillId: string, tier: Tier, d: Difficulty, rng: Rng): Item {
  const base = { skillId, tier, difficulty: d, minigame: "ten-frame" as const, promptLang: "vi-VN" as const };
  if (skillId === "math.sub") return takeAwayItem(base, tier, d, rng);
  if (tier === "mam") {
    if (d <= 2) {
      const n = d === 1 ? randInt(rng, 2, 5) : randInt(rng, 6, 10);
      const thing = pick(rng, THINGS);
      return {
        ...base,
        id: `${skillId}:mam:frame:${thing.asset}:${n}`,
        prompt: `Đặt ${n} ${thing.name} vào khung nhé! Chạm vào ô trống, mỗi ô một ${thing.name}.`,
        hints: [
          "Mỗi ô chỉ đặt một thôi.",
          `Vừa chạm vừa đếm to: một, hai, ba… tới ${n} thì dừng.`,
          n > 5 ? `Đặt đầy hàng trên là 5, rồi thêm ${n - 5} ở hàng dưới. Xong thì bấm Xong.` : `Đặt ${n} ô ở hàng trên rồi bấm Xong.`,
        ],
        payload: { frames: 1, given: 0, target: n, asset: thing.asset },
      };
    }
    const a = randInt(rng, 2, d === 3 ? 5 : 7);
    const b = randInt(rng, 1, 10 - a);
    return {
      ...base,
      id: `${skillId}:mam:frame:${a}+${b}`,
      prompt: `Khung có ${a} chấm rồi. Thêm ${b} chấm nữa nhé!`,
      hints: [`Khung có sẵn ${a} chấm. Đừng đếm lại — đếm tiếp từ ${a}.`, `Chạm ô trống và đếm tiếp: ${a + 1}${b > 1 ? `, ${a + 2}` : ""}…`, `${a} thêm ${b} là ${a + b}. Thêm ${b} chấm rồi bấm Xong.`],
      payload: { frames: 1, given: a, target: a + b },
    };
  }
  if (d <= 2) {
    const k = randInt(rng, d === 1 ? 5 : 2, 9);
    return {
      ...base,
      id: `${skillId}:choi:frame:${k}+?=10`,
      prompt: `Khung có ${k} chấm. Thêm chấm cho đủ 10 nhé!`,
      hints: ["Khung mười đầy là 10 chấm.", "Đếm xem còn mấy ô trống.", `${k} + ${10 - k} = 10. Lấp đầy các ô trống rồi bấm Xong.`],
      payload: { frames: 1, given: k, target: 10 },
    };
  }
  const a = randInt(rng, d === 3 ? 7 : 5, 9);
  const b = randInt(rng, 11 - a, d >= 5 ? 9 : Math.min(9, 15 - a));
  const fill = 10 - a;
  return {
    ...base,
    id: `${skillId}:choi:frame:${a}+${b}`,
    prompt: `${a} + ${b} = ? Khung đầu có ${a} chấm. Thêm ${b} chấm nữa — lấp đầy khung đầu rồi sang khung sau.`,
    hints: ["Lấp đầy khung đầu trước: khung đầy là 10.", `${a} thêm ${fill} là 10, còn ${b - fill} chấm đặt sang khung sau.`, `${a} + ${b} = ${a + b}. Thêm ${b} chấm rồi bấm Xong.`],
    payload: { frames: 2, given: a, target: a + b },
  };
}

/**
 * Bớt trên khung mười. Mầm: có a chấm (≤ 5, rồi ≤ 10), gạch bớt b. Chồi mức 1–2: một khung, mức 3+: hai khung, a − b qua 10
 * (gạch hết khung sau rồi gạch tiếp ở khung đầu).
 */
function takeAwayItem(base: Omit<Item, "id" | "prompt" | "hints" | "payload">, tier: Tier, d: Difficulty, rng: Rng): Item {
  if (tier === "mam" || d <= 2) {
    const a = tier === "mam" ? randInt(rng, d === 1 ? 3 : 5, d === 1 ? 5 : 10) : randInt(rng, 6, 10);
    const b = randInt(rng, 1, a - 1);
    return {
      ...base,
      id: `${base.skillId}:${tier}:frame:${a}-${b}`,
      prompt: `Khung có ${a} chấm. Bớt đi ${b} chấm nhé! Chạm vào chấm để gạch đi.`,
      hints: ["Chạm vào một chấm là gạch nó đi.", `Gạch từng chấm và đếm: một, hai… tới ${b} thì dừng.`, `${a} bớt ${b} còn ${a - b}. Gạch ${b} chấm rồi bấm Xong.`],
      payload: { frames: 1, given: a, target: a - b, take: true },
    };
  }
  const a = randInt(rng, 11, d === 3 ? 14 : 18);
  const b = randInt(rng, a - 9, 9);
  const over = a - 10;
  return {
    ...base,
    id: `${base.skillId}:choi:frame:${a}-${b}`,
    prompt: `${a} − ${b} = ? Có ${a} chấm trên hai khung. Gạch bớt ${b} chấm — gạch hết khung sau rồi gạch tiếp ở khung đầu.`,
    hints: [`Khung sau có ${over} chấm: gạch hết là bớt được ${over}.`, `Còn phải bớt ${b - over} nữa ở khung đầu: 10 − ${b - over} = ${10 - (b - over)}.`, `${a} − ${b} = ${a - b}. Gạch ${b} chấm rồi bấm Xong.`],
    payload: { frames: 2, given: a, target: a - b, take: true },
  };
}

