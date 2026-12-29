import type { Difficulty, Item, Tier } from "../../content/types";
import { randInt, shuffle, type Rng } from "../../lib/random";

/** Phần câu "Bảng số" khi xin 1 câu: So sánh số (Chồi, Tán) — tìm chỗ của số; Nhân (Chồi, Tán) — tô số đếm thêm. */
export const CHART_SHARE = 0.2;

/** Hàng của số n (0 = hàng 1–10). */
const rowOf = (n: number) => Math.floor((n - 1) / 10);

/**
 * Tìm chỗ của số: bảng `rows` hàng, vài ô trống gồm ô của số cần tìm và ô "bẫy" ngay trên/dưới (lệch 10) hoặc bên cạnh (lệch 1).
 * Chồi: mức 1 bảng 1–30, mức 2 bảng 5 hàng, mức 3+ bảng 4–6 hàng bất kỳ trong 1–100. Tán: bảng 6–10 hàng, nhiều ô trống hơn.
 */
export function chartFindItem(skillId: string, tier: Tier, d: Difficulty, rng: Rng): Item {
  const rows = tier === "choi" ? (d === 1 ? 3 : d === 2 ? 5 : randInt(rng, 4, 6)) : randInt(rng, 6, 10);
  const firstRow = tier === "choi" && d === 1 ? 0 : randInt(rng, 0, 10 - rows);
  const from = firstRow * 10 + 1;
  const end = from + rows * 10 - 1;
  // Số cần tìm không nằm ở hàng/cột biên để luôn có ô bẫy hai phía.
  const target = randInt(rng, from + 10, end - 10);
  // Ô ngay trên/dưới luôn có trong bảng; ô bên cạnh chỉ khi cùng hàng.
  const traps = shuffle(rng, [target - 10, target + 10, ...[target - 1, target + 1].filter((n) => rowOf(n) === rowOf(target))]);
  const trapCount = tier === "choi" ? (d <= 2 ? 1 : 2) : d <= 2 ? 2 : 3;
  const blanks = new Set([target, ...traps.slice(0, trapCount)]);
  const extra = tier === "choi" ? (d <= 2 ? 1 : 2) : 2;
  for (let tries = 0; blanks.size < 1 + trapCount + extra && tries < 50; tries++) blanks.add(randInt(rng, from, end));
  const tens = Math.floor(target / 10);
  const ones = target % 10;
  return {
    id: `${skillId}:${tier}:chart-find:${from}-${rows}:${target}:${[...blanks].sort((a, b) => a - b).join(",")}`,
    skillId,
    tier,
    difficulty: d,
    promptLang: "vi-VN",
    minigame: "hundred-chart",
    prompt: `Số ${target} nằm ở ô trống nào? Chạm vào ô đó nhé!`,
    hints: [
      "Mỗi hàng có 10 số: sang phải một ô là thêm 1, xuống một hàng là thêm 10.",
      `Số ${target} ở hàng có các số từ ${rowOf(target) * 10 + 1} đến ${rowOf(target) * 10 + 10}.`,
      ones === 0 ? `${target} là số cuối của hàng (${tens} chục).` : `${target} = ${tens} chục và ${ones} đơn vị: ngay sau số ${target - 1}.`,
    ],
    payload: { from, rows, find: { target, blanks: shuffle(rng, [...blanks]) } },
  };
}

/** Bảng vừa đủ để tô khoảng 6 số (ít nhất 2 hàng). */
const rowsFor = (step: number) => Math.min(10, Math.max(2, Math.ceil((step * 6) / 10)));

/** Đếm thêm: Chồi đếm thêm 2, 5, 10 (mức 3+ thêm 3, 4); Tán theo bảng nhân 3–9. Luôn bắt đầu từ chính bước đếm, bảng từ 1. */
export function chartSkipItem(skillId: string, tier: Tier, d: Difficulty, rng: Rng): Item {
  const steps = tier === "choi" ? (d <= 2 ? [2, 5, 10] : [2, 3, 4, 5]) : d <= 2 ? [3, 4, 6] : [6, 7, 8, 9];
  const step = steps[randInt(rng, 0, steps.length - 1)]!;
  const rows = rowsFor(step);
  const mul = tier === "tan";
  const first = [1, 2, 3].map((k) => k * step).join(", ");
  return {
    id: `${skillId}:${tier}:chart-skip:${step}:${rows}`,
    skillId,
    tier,
    difficulty: d,
    promptLang: "vi-VN",
    minigame: "hundred-chart",
    prompt: mul ? `Tô tất cả các số trong bảng nhân ${step} (${step} × 1, ${step} × 2, …) có trên bảng, rồi bấm Xong.` : `Đếm thêm ${step}: tô các số ${first}… trên bảng, rồi bấm Xong.`,
    hints: [
      `Bắt đầu từ ${step}, mỗi lần đếm thêm ${step}.`,
      `Các số đầu tiên: ${first}.`,
      `Nhìn số vừa tô, đếm thêm ${step} ô nữa là tới số tiếp theo.`,
    ],
    payload: { from: 1, rows, skip: { start: step, step } },
  };
}
