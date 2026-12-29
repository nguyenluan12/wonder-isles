import { pick, shuffle, type Rng } from "../lib/random";

/** Bộ hình cho tranh "Tìm điểm khác nhau" (Toán dùng hình khối; Xưởng cho chọn chủ đề). */
export const SPOT_THEMES = {
  shapes: ["shape-circle", "shape-square", "shape-triangle", "shape-star", "shape-heart"],
  animals: ["cat", "dog", "rabbit", "bird", "fish", "duck", "pig", "cow"],
  fruits: ["apple", "banana", "orange", "watermelon", "strawberry"],
  toys: ["teddy", "ball", "kite", "drum", "balloon", "bus", "boat", "crayon"],
  /** Chữ dễ nhầm — ô là chữ, không phải hình (`glyphs`). */
  letters: ["b", "d", "p", "q"],
} as const satisfies Record<string, readonly string[]>;
/** Chủ đề mà ô là chữ. */
export const SPOT_GLYPH_THEMES: readonly SpotTheme[] = ["letters"];
export type SpotTheme = keyof typeof SPOT_THEMES;
export const SPOT_THEME_IDS = Object.keys(SPOT_THEMES) as SpotTheme[];

/**
 * Hai tranh `cols × rows` (ô trống ~20%); tranh phải khác tranh trái đúng `n` ô: đổi hình, mất hình hoặc thêm hình.
 */
export function spotPictures(rng: Rng, cols: number, rows: number, n: number, assets: readonly string[]) {
  const cells = cols * rows;
  const left: (string | null)[] = Array.from({ length: cells }, () => (rng() < 0.8 ? pick(rng, assets) : null));
  const right = [...left];
  for (const k of shuffle(rng, Array.from({ length: cells }, (_, i) => i)).slice(0, n)) {
    const was = left[k];
    right[k] = was === null ? pick(rng, assets) : rng() < 0.3 ? null : pick(rng, assets.filter((s) => s !== was));
  }
  return { left, right };
}
