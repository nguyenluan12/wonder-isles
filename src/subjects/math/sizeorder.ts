import type { Difficulty, Item } from "../../content/types";
import { pick, randInt, shuffle, type Rng } from "../../lib/random";

/** Phần câu Đo lường của Mầm (khi xin 1 câu) là "Xếp theo thứ tự lớn nhỏ". */
export const SIZE_ORDER_SHARE = 0.25;

const THINGS = [
  { asset: "teddy", name: "gấu bông" },
  { asset: "ball", name: "quả bóng" },
  { asset: "apple", name: "quả táo" },
  { asset: "fish", name: "con cá" },
  { asset: "star", name: "ngôi sao" },
  { asset: "balloon", name: "quả bóng bay" },
] as const;

/**
 * Mức 1: 3 vật, từ nhỏ đến lớn. Mức 2: thêm chiều ngược lại. Mức 3: 4 vật, có tháp khối (cao – thấp). Mức 4+: tới 5.
 * Dãy ban đầu không bao giờ đã xếp sẵn (xuôi hay ngược).
 */
export function sizeOrderItem(skillId: string, d: Difficulty, rng: Rng): Item {
  const n = d <= 2 ? 3 : d === 3 ? 4 : randInt(rng, 4, 5);
  const tower = d >= 3 && rng() < 0.4;
  const order = d === 1 ? "small-first" : rng() < 0.5 ? "small-first" : "big-first";
  const pool = Array.from({ length: tower ? 6 : 8 }, (_, k) => k + 1);
  const chosen = shuffle(rng, pool).slice(0, n);
  let sizes = shuffle(rng, chosen);
  const asc = [...sizes].sort((a, b) => a - b).join();
  const desc = [...sizes].sort((a, b) => b - a).join();
  if (sizes.join() === asc || sizes.join() === desc) sizes = [sizes[1]!, sizes[0]!, ...sizes.slice(2)];
  const thing = tower ? { asset: "brick", name: "tháp" } : pick(rng, THINGS);
  const small = order === "small-first";
  const what = tower ? "các tháp" : `các ${thing.name}`;
  return {
    id: `${skillId}:mam:size:${tower ? "tower" : thing.asset}:${order}:${sizes.join("-")}`,
    skillId,
    tier: "mam",
    difficulty: d,
    minigame: "size-order",
    prompt: tower
      ? `Chạm vào ${what} từ ${small ? "thấp nhất đến cao nhất" : "cao nhất đến thấp nhất"} nhé!`
      : `Chạm vào ${what} từ ${small ? "nhỏ nhất đến lớn nhất" : "lớn nhất đến nhỏ nhất"} nhé!`,
    promptLang: "vi-VN",
    hints: [
      tower ? "Tháp nào ít khối nhất thì thấp nhất." : "Nhìn kỹ: cái nào bé xíu, cái nào to nhất?",
      small ? (tower ? "Tìm tháp thấp nhất trước." : "Tìm cái nhỏ nhất trước.") : tower ? "Tìm tháp cao nhất trước." : "Tìm cái to nhất trước.",
      "Chạm vào cái đang sáng nhé!",
    ],
    payload: { asset: thing.asset, name: thing.name, sizes, order, ...(tower ? { style: "tower" as const } : {}) },
  };
}
