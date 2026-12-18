/**
 * "Nối số": hình vẽ bằng các điểm (tọa độ 0–100, theo chiều kim đồng hồ). Mầm đếm 1→N; Chồi đếm thêm 2, 5, 10
 * (nền tảng của phép nhân).
 */
import type { Difficulty, Item } from "../../content/types";
import type { Rng } from "../../lib/random";

type Pt = { x: number; y: number };
type Shape = { name: string; picture: string; points: Pt[] };

const P = (...xy: number[]): Pt[] => Array.from({ length: xy.length / 2 }, (_, i) => ({ x: xy[2 * i]!, y: xy[2 * i + 1]! }));

/** Ngôi sao 5 cánh: 10 điểm xen kẽ cánh ngoài / góc trong. */
const STAR: Pt[] = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 === 0 ? 48 : 23;
  const a = ((-90 + i * 36) * Math.PI) / 180;
  return { x: Math.round(50 + r * Math.cos(a)), y: Math.round(52 + r * Math.sin(a)) };
});

export const DOTS_SHAPES: Shape[] = [
  { name: "cái lều", picture: "obj-tent", points: P(50, 8, 94, 90, 6, 90) },
  { name: "món quà", picture: "obj-gift", points: P(10, 10, 90, 10, 90, 90, 10, 90) },
  { name: "ngôi nhà", picture: "house-3", points: P(50, 4, 94, 44, 94, 94, 6, 94, 6, 44) },
  { name: "ngọn núi", picture: "obj-mountain", points: P(4, 90, 34, 30, 50, 52, 70, 12, 96, 90) },
  { name: "con thuyền", picture: "boat", points: P(50, 4, 80, 50, 98, 58, 78, 92, 22, 92, 2, 58, 50, 58) },
  { name: "con cá", picture: "fish", points: P(4, 24, 28, 50, 4, 76, 44, 88, 82, 70, 96, 50, 82, 30, 44, 12) },
  { name: "trái tim", picture: "shape-heart", points: P(50, 26, 64, 8, 84, 6, 98, 24, 92, 50, 50, 94, 8, 50, 2, 24, 16, 6, 36, 8) },
  { name: "ngôi sao", picture: "shape-star", points: STAR },
];

/** Số điểm tối đa của hình Mầm theo độ khó. */
export const DOTS_MAX: Record<Difficulty, number> = { 1: 4, 2: 6, 3: 8, 4: 10, 5: 10 };
/** Tỉ lệ câu "Nối số" khi xin một câu. */
export const DOTS_SHARE = 0.15;

function pickShape(max: number, min: number, rng: Rng): Shape {
  const fit = DOTS_SHAPES.filter((s) => s.points.length <= max && s.points.length >= min);
  const pool = fit.length ? fit : DOTS_SHAPES.filter((s) => s.points.length <= max);
  return pool[Math.floor(rng() * pool.length)]!;
}

export function dotsItem(skillId: string, difficulty: Difficulty, rng: Rng): Item {
  const max = DOTS_MAX[difficulty];
  const shape = pickShape(max, Math.max(3, max - 3), rng);
  const n = shape.points.length;
  return {
    id: `${skillId}:mam:dots:${shape.picture}`,
    skillId,
    tier: "mam",
    difficulty,
    promptLang: "vi-VN",
    minigame: "connect-dots",
    prompt: `Nối các số từ 1 đến ${n} để xem hình gì nhé!`,
    hints: ["Bắt đầu từ số 1 nhé.", "Đọc to từng số: một, hai, ba… số tiếp theo là số mấy?", `Thứ tự: ${Array.from({ length: n }, (_, i) => i + 1).join(" → ")}`],
    payload: { points: shape.points, picture: shape.picture, name: shape.name },
  };
}

/** Đếm thêm: độ khó 1–2 đếm thêm 2, 3 đếm thêm 5, 4–5 đếm thêm 10. */
export function skipDotsItem(skillId: string, difficulty: Difficulty, rng: Rng): Item {
  const step = difficulty <= 2 ? 2 : difficulty === 3 ? 5 : 10;
  const shape = pickShape(10, 5, rng);
  const labels = shape.points.map((_, i) => step * (i + 1));
  return {
    id: `${skillId}:choi:dots:${step}:${shape.picture}`,
    skillId,
    tier: "choi",
    difficulty,
    promptLang: "vi-VN",
    minigame: "connect-dots",
    prompt: `Đếm thêm ${step}: nối ${labels.slice(0, 3).join(", ")}… để xem hình gì nhé!`,
    hints: [`Bắt đầu từ ${step}, mỗi lần cộng thêm ${step}.`, `${labels[0]} + ${step} = ${labels[1]}, rồi ${labels[1]} + ${step} = ?`, `Thứ tự: ${labels.join(" → ")}`],
    payload: { points: shape.points, start: step, step, picture: shape.picture, name: shape.name },
  };
}
