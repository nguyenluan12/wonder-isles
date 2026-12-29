import type { Difficulty, Item, Tier } from "../../content/types";
import { pick, randInt, shuffle, type Rng } from "../../lib/random";

/** Phần câu Nhận biết hình của Mầm/Chồi (khi xin 1 câu) là "Tìm điểm khác nhau". */
export const SPOT_SHARE = 0.2;

const SHAPES = ["shape-circle", "shape-square", "shape-triangle", "shape-star", "shape-heart"] as const;

/**
 * Hai tranh hình khối; tranh phải khác tranh trái ở vài ô (đổi hình, mất hình hoặc thêm hình).
 * Mức (Chồi +1): 1 → lưới 2×2, 1 chỗ; 2 → 3×2, 1–2 chỗ; 3 → 3×3, 2 chỗ; 4 → 3×3, 3 chỗ; 5 → 4×3, 3–4 chỗ.
 */
export function spotItem(skillId: string, tier: Tier, d: Difficulty, rng: Rng): Item {
  const lvl = Math.min(5, d + (tier === "choi" ? 1 : 0));
  const [cols, rows] = lvl <= 1 ? [2, 2] : lvl === 2 ? [3, 2] : lvl <= 4 ? [3, 3] : [4, 3];
  const n = lvl <= 1 ? 1 : lvl === 2 ? randInt(rng, 1, 2) : lvl === 3 ? 2 : lvl === 4 ? 3 : randInt(rng, 3, 4);
  const cells = cols * rows;
  const left: (string | null)[] = Array.from({ length: cells }, () => (rng() < 0.8 ? pick(rng, SHAPES) : null));
  const right = [...left];
  for (const k of shuffle(rng, Array.from({ length: cells }, (_, i) => i)).slice(0, n)) {
    const was = left[k];
    right[k] = was === null ? pick(rng, SHAPES) : rng() < 0.3 ? null : pick(rng, SHAPES.filter((s) => s !== was));
  }
  const code = (a: string | null) => (a ? a.slice(6, 8) : "__");
  return {
    id: `${skillId}:${tier}:spot:${cols}x${rows}:${left.map(code).join("")}:${right.map(code).join("")}`,
    skillId,
    tier,
    difficulty: d,
    minigame: "spot-difference",
    prompt: `Hai bức tranh có ${n} chỗ khác nhau. Chạm vào chỗ khác ở tranh bên phải nhé!`,
    promptLang: "vi-VN",
    hints: [
      "So từng ô của hai tranh, từ trên xuống dưới.",
      "Có ô đổi hình, có ô mất hình hoặc thêm hình.",
      "Chạm vào ô đang sáng nhé!",
    ],
    payload: { cols, rows, left, right },
  };
}
