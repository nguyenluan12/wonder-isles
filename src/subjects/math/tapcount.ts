import type { Difficulty, Item } from "../../content/types";
import { pick, randInt, shuffle, type Rng } from "../../lib/random";

/** Phần câu Cộng của Mầm (khi xin 1 câu) là "Chạm để đếm". */
export const TAP_SHARE = 0.25;

const THINGS = [
  { asset: "apple", name: "quả táo", unit: "quả" },
  { asset: "orange", name: "quả cam", unit: "quả" },
  { asset: "ball", name: "quả bóng", unit: "quả" },
  { asset: "fish", name: "con cá", unit: "con" },
  { asset: "duck", name: "con vịt", unit: "con" },
  { asset: "chicken", name: "con gà", unit: "con" },
  { asset: "bee", name: "con ong", unit: "con" },
  { asset: "star", name: "ngôi sao", unit: "ngôi" },
];

/**
 * Chạm để đếm: mức 1 một nhóm (đếm tới 5), từ mức 2 hai nhóm cùng loại cộng lại (tổng ≤ 7, rồi ≤ 10).
 * Lời nhắc không có số (bé phải đếm); phương án sai gần đúng, có số của một nhóm để bắt lỗi "chỉ đếm một nhóm".
 */
export function tapCountItem(skillId: string, d: Difficulty, rng: Rng): Item {
  const thing = pick(rng, THINGS);
  const max = d === 1 ? 5 : d === 2 ? 7 : 10;
  const counts = d === 1 ? [randInt(rng, 2, max)] : (() => {
    const a = randInt(rng, 1, max - 1);
    return [a, randInt(rng, 1, max - a)];
  })();
  const total = counts.reduce((s, n) => s + n, 0);
  const near = shuffle(rng, [total - 1, total + 1, total + 2, total - 2].filter((n) => n >= 1 && n <= 10 && n !== total));
  const group = counts.length > 1 ? counts.filter((n) => n !== total) : [];
  const wrong = [...new Set([...group.slice(0, 1), ...near])].slice(0, 2);
  const two = counts.length > 1;
  return {
    id: `${skillId}:mam:tap:${thing.asset}:${counts.join(",")}`,
    skillId,
    tier: "mam",
    difficulty: d,
    minigame: "tap-count",
    prompt: two ? `Có tất cả bao nhiêu ${thing.name}? Chạm vào từng ${thing.unit} để đếm nhé!` : `Có bao nhiêu ${thing.name}? Chạm vào từng ${thing.unit} để đếm nhé!`,
    promptLang: "vi-VN",
    hints: [
      `Chạm vào từng ${thing.unit}, mỗi ${thing.unit} đếm một lần.`,
      two ? "Đếm hết nhóm bên trái rồi đếm tiếp sang nhóm bên phải — đừng đếm lại từ một." : `Đếm xong ${thing.unit} cuối cùng là được bao nhiêu thì chọn số đó.`,
      two ? `${counts[0]} thêm ${counts[1]} là ${total}. Chạm vào số ${total} nhé!` : `Có ${total} ${thing.name}. Chạm vào số ${total} nhé!`,
    ],
    payload: { groups: counts.map((count) => ({ asset: thing.asset, count })), choices: shuffle(rng, [total, ...wrong]) },
  };
}
