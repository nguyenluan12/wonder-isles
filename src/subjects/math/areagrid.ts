import { areaRects } from "../../content/area";
import type { Difficulty, Item } from "../../content/types";
import { pick, randInt, type Rng } from "../../lib/random";

/** Phần câu Chu vi – diện tích của Tán (khi xin 1 câu) là "Lưới diện tích". */
export const AREA_GRID_SHARE = 0.3;

/**
 * Mức 1–2: chỉ diện tích (lưới 6 × 4 rồi 8 × 5); từ mức 3 thêm chu vi — chọn diện tích có ít nhất hai hình chữ nhật
 * vừa lưới để bé phải nghĩ (vd. 6 ô: 1 × 6 chu vi 14 hay 2 × 3 chu vi 10).
 */
export function areaGridItem(skillId: string, d: Difficulty, rng: Rng): Item {
  const [cols, rows] = d <= 1 ? [6, 4] : d === 2 ? [8, 5] : d === 3 ? [8, 5] : [10, 6];
  const withPerimeter = d >= 3;
  let area = 0;
  let perimeter: number | undefined;
  for (let tries = 0; tries < 50; tries++) {
    area = randInt(rng, d <= 1 ? 3 : 4, d <= 1 ? 12 : d === 2 ? 20 : d === 3 ? 18 : 30);
    const rects = areaRects(cols, rows, area);
    if (rects.length === 0) continue;
    if (!withPerimeter) break;
    if (rects.length < 2) continue;
    const [w, h] = pick(rng, rects);
    perimeter = 2 * (w + h);
    break;
  }
  if (areaRects(cols, rows, area, perimeter).length === 0) {
    area = 6;
    perimeter = withPerimeter ? 10 : undefined;
  }
  const ask = perimeter !== undefined ? ` và chu vi ${perimeter} cạnh ô` : "";
  return {
    id: `${skillId}:tan:grid:${cols}x${rows}:${area}:${perimeter ?? "-"}`,
    skillId,
    tier: "tan",
    difficulty: d,
    minigame: "area-grid",
    prompt: `Tô một hình chữ nhật có diện tích ${area} ô vuông${ask} nhé! Chạm vào ô để tô, xong thì bấm Xong.`,
    promptLang: "vi-VN",
    hints: [
      "Diện tích là số ô vuông bên trong hình.",
      perimeter !== undefined ? "Chu vi là số cạnh ô quanh mép hình: (dài + rộng) × 2." : `Tìm hai số nhân với nhau được ${area}: đó là chiều dài và chiều rộng.`,
      perimeter !== undefined ? `Thử hình có (dài + rộng) = ${perimeter / 2} và dài × rộng = ${area}.` : "Tô theo các ô đang sáng nhé!",
    ],
    payload: { cols, rows, area, ...(perimeter !== undefined ? { perimeter } : {}) },
  };
}
