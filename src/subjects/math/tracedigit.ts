import type { Difficulty, Item } from "../../content/types";
import { pick, randInt, type Rng } from "../../lib/random";

/** Phần câu So sánh số của Mầm (khi xin 1 câu) là "Đếm rồi tô số". */
export const TRACE_SHARE = 0.25;

const WORDS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
const THINGS = [
  { asset: "apple", name: "quả táo" },
  { asset: "duck", name: "con vịt" },
  { asset: "star", name: "ngôi sao" },
  { asset: "fish", name: "con cá" },
  { asset: "ball", name: "quả bóng" },
  { asset: "bee", name: "con ong" },
];

/** Đếm rồi tô số: hiện n đồ vật (mức 1: 1–5, từ mức 2: 1–9, từ mức 4 có cả số 0 — "không có quả nào"), bé tô chữ số n. */
export function traceDigitItem(skillId: string, d: Difficulty, rng: Rng): Item {
  const thing = pick(rng, THINGS);
  const n = randInt(rng, d >= 4 ? 0 : 1, d === 1 ? 5 : 9);
  return {
    id: `${skillId}:mam:trace:${n}:${thing.asset}`,
    skillId,
    tier: "mam",
    difficulty: d,
    minigame: "trace-letter",
    prompt: n === 0 ? `Không có ${thing.name} nào cả! Tô số 0 nhé.` : `Có ${n} ${thing.name}. Đếm lại rồi tô số ${n} nhé!`,
    promptLang: "vi-VN",
    hints: ["Bắt đầu ở chấm xanh số 1 nhé.", "Tô theo nét mờ: xong nét số 1 rồi mới tới nét số 2.", "Nhìn chấm tím chạy, rồi tô theo nhé!"],
    payload: { letter: String(n), say: WORDS[n]!, ...(n > 0 ? { visuals: [{ asset: thing.asset, count: n }] } : {}) },
  };
}
