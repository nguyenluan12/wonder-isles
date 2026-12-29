import { PAINT_COLORS, type PAINT_SHAPES } from "../../content/payloads";
import type { Difficulty, Item, PaintItPayload } from "../../content/types";
import { randInt, shuffle, type Rng } from "../../lib/random";

/** Phần câu Nhận biết hình Mầm khi xin 1 câu là "Tô màu theo lời" với hình vẽ. */
export const PAINT_SHAPES_SHARE = 0.15;

type Shape = (typeof PAINT_SHAPES)[number];
type Color = (typeof PAINT_COLORS)[number];
const NAME: Record<Shape, string> = { circle: "hình tròn", square: "hình vuông", triangle: "hình tam giác", rect: "hình chữ nhật", star: "hình ngôi sao", heart: "hình trái tim" };
const COLOR_VI: Record<Color, string> = { red: "đỏ", yellow: "vàng", blue: "xanh dương", green: "xanh lá", orange: "cam", purple: "tím", pink: "hồng", brown: "nâu", black: "đen", white: "trắng" };
const FEATURE: Record<Shape, string> = {
  circle: "Hình tròn tròn xoe, không có góc",
  square: "hình vuông có 4 cạnh dài bằng nhau",
  triangle: "hình tam giác có 3 cạnh, 3 góc",
  rect: "hình chữ nhật có 2 cạnh dài, 2 cạnh ngắn",
  star: "hình ngôi sao có 5 cánh nhọn",
  heart: "hình trái tim như quả tim",
};
/** Màu dễ phân biệt cho trẻ Mầm (không trắng/đen/nâu). */
const BRIGHT: Color[] = ["red", "yellow", "blue", "green", "orange", "purple", "pink"];

/**
 * Tô các hình theo lời: d1 2 hình (tô 1), d2 3 hình (tô 2), d3 3–4 hình có thể lặp loại, d4–5 4–5 hình.
 * Mọi hình cùng loại tô cùng màu ("Tô các hình tròn màu đỏ"); có loại để trống từ d2. d1–2 chỉ dùng tròn/vuông/tam giác.
 */
export function paintShapesItem(skillId: string, d: Difficulty, rng: Rng): Item {
  const pool: Shape[] = d <= 2 ? ["circle", "square", "triangle"] : ["circle", "square", "triangle", "rect", "star", "heart"];
  const kinds = shuffle(rng, pool).slice(0, d <= 1 ? 2 : 3);
  const total = d <= 1 ? 2 : d <= 2 ? 3 : d <= 3 ? randInt(rng, 3, 4) : randInt(rng, 4, 5);
  const shapes = shuffle(rng, [...kinds, ...Array.from({ length: total - kinds.length }, () => kinds[randInt(rng, 0, kinds.length - 1)]!)]).slice(0, total);
  const present = kinds.filter((k) => shapes.includes(k));
  const colors = shuffle(rng, BRIGHT);
  // d1: tô một loại; từ d2 để trống đúng một loại (nếu có ≥2 loại).
  const painted = d <= 1 ? present.slice(0, 1) : present.slice(0, Math.max(1, present.length - 1));
  const colorOf = new Map<Shape, Color | null>(present.map((k) => [k, null]));
  painted.forEach((k, i) => colorOf.set(k, colors[i]!));
  const used = painted.map((k) => colorOf.get(k)!);
  const extra = colors.slice(painted.length, painted.length + (d <= 2 ? 1 : 2));
  const palette = PAINT_COLORS.filter((c) => used.includes(c) || extra.includes(c));
  const count = (k: Shape) => shapes.filter((s) => s === k).length;
  const parts = painted.map((k) => `${count(k) > 1 ? `các ${NAME[k]}` : NAME[k]} màu ${COLOR_VI[colorOf.get(k)!]}`);
  const blank = present.filter((k) => !colorOf.get(k));
  const payload: PaintItPayload = {
    objects: shapes.map((k) => ({ shape: k, name: NAME[k] })),
    palette,
    targets: shapes.map((k) => colorOf.get(k) ?? null),
  };
  return {
    id: `gen.math.paint.${shapes.join("-")}.${used.join("-")}`,
    skillId,
    tier: "mam",
    difficulty: d,
    minigame: "paint-it",
    prompt: `Tô ${parts.join(", ")} nhé!${blank.length ? ` ${blank.map((k) => NAME[k]).join(", ")} để trống.`.replace(/ h/, " H") : ""}`,
    promptLang: "vi-VN",
    hints: [
      "Chọn màu trước rồi chạm vào hình. Chạm lại cùng màu thì xóa màu.",
      present.map((k) => FEATURE[k]).join("; ").replace(/^h/, "H") + ".",
      painted.map((k) => `${NAME[k]}: ${COLOR_VI[colorOf.get(k)!]}`).join("; ") + (count(painted[0]!) > 1 || painted.some((k) => count(k) > 1) ? " — nhớ tô hết các hình cùng loại." : "."),
    ],
    payload,
  };
}
