import type { Difficulty, Item, Tier } from "../../content/types";
import { randInt, shuffle, type Rng } from "../../lib/random";

/** Phần câu Cộng (Chồi, Tán) và Nhân (Tán) là "Chọn hết phép tính bằng N" (khi xin 1 câu). */
export const PICK_SHARE = 0.2;

/** Số cần làm ra theo môn, dải, mức: Cộng Chồi mức 1–2 làm ra 10 trở xuống, rồi tới 20; Tán tới 100 (số tròn chục ở mức 4–5). */
function addTarget(tier: Tier, d: Difficulty, rng: Rng): number {
  if (tier === "choi") return d <= 2 ? randInt(rng, 6, 10) : d === 3 ? randInt(rng, 11, 15) : randInt(rng, 12, 20);
  return d <= 2 ? randInt(rng, 11, 20) : d === 3 ? randInt(rng, 21, 50) : 10 * randInt(rng, 4, 10);
}

/** Các số có ≥ 2 cách viết thành tích hai thừa số 2–10 (kể cả đổi chỗ), theo mức. */
const MUL_TARGETS: Record<"low" | "high", number[]> = { low: [6, 8, 10, 12, 16, 18], high: [12, 16, 18, 20, 24, 30, 36, 40] };

/**
 * Chọn hết: 2–3 thẻ đúng (phép tính bằng đúng số cần làm ra, không trùng nhau) và 3 thẻ sai sát nút (lệch 1–2, hoặc 10 ở mức cao).
 * Thẻ sai của Cộng mang nhãn `add.forgot-carry` khi lệch đúng 10 (quên nhớ).
 */
export function pickSumsItem(skillId: "math.add" | "math.mul", tier: Tier, d: Difficulty, rng: Rng): Item {
  const mul = skillId === "math.mul";
  const target = mul ? MUL_TARGETS[d <= 2 ? "low" : "high"][randInt(rng, 0, MUL_TARGETS[d <= 2 ? "low" : "high"].length - 1)]! : addTarget(tier, d, rng);
  const sign = mul ? "×" : "+";
  const textOf = (a: number, b: number) => `${a} ${sign} ${b}`;
  const rights: string[] = [];
  if (mul) {
    for (let a = 2; a <= 10; a++) if (target % a === 0 && target / a >= 2 && target / a <= 10) rights.push(textOf(a, target / a));
  } else {
    for (let a = 1; a < target; a++) rights.push(textOf(a, target - a));
  }
  const right = shuffle(rng, rights).slice(0, Math.min(3, rights.length));
  const wrong = new Map<string, string | undefined>();
  const offsets = !mul && d >= 4 ? [-10, 10, -1, 1, -2, 2] : [-1, 1, -2, 2, -3, 3];
  for (let tries = 0; wrong.size < 3 && tries < 200; tries++) {
    const off = offsets[randInt(rng, 0, offsets.length - 1)]!;
    const v = target + off;
    let a: number, b: number;
    if (mul) {
      a = randInt(rng, 2, 10);
      b = randInt(rng, 2, 10);
      if (a * b !== v) continue;
    } else {
      if (v < 2) continue;
      a = randInt(rng, 1, v - 1);
      b = v - a;
    }
    const text = textOf(a, b);
    if (!wrong.has(text)) wrong.set(text, !mul && Math.abs(off) === 10 ? "add.forgot-carry" : undefined);
  }
  // Tích sát nút hiếm khi rơi trúng; bù bằng một phép đúng có số thứ hai tăng thêm.
  for (let k = 0; wrong.size < 3; k++) {
    const [a, b] = right[k % right.length]!.split(` ${sign} `).map(Number) as [number, number];
    const text = textOf(a, b + 1 + Math.floor(k / right.length));
    if (!wrong.has(text)) wrong.set(text, undefined);
  }
  const cards = shuffle(rng, [
    ...right.map((text) => ({ text, ok: true })),
    ...[...wrong].map(([text, errorTag]) => ({ text, ok: false, ...(errorTag ? { errorTag } : {}) })),
  ]).map((c, i) => ({ id: `c${i}`, ...c }));
  const word = mul ? "phép nhân" : "phép cộng";
  return {
    id: `${skillId}:${tier}:pick:${target}:${cards.map((c) => c.text).join("|")}`,
    skillId,
    tier,
    difficulty: d,
    minigame: "pick-all",
    prompt: `Chọn TẤT CẢ ${word} có kết quả bằng ${target}, rồi bấm Xong.`,
    promptLang: "vi-VN",
    hints: [`Tính nhẩm từng thẻ, xem thẻ nào ra đúng ${target}.`, `Có ${right.length} thẻ đúng.`, `Chọn: ${right.join(", ")}.`],
    payload: { cards },
  };
}
