import type { Difficulty, Item, Tier } from "../../content/types";
import { randInt, shuffle, type Rng } from "../../lib/random";

/** Phần câu Nhận biết hình (Mầm/Chồi) và Hình học (Tán) khi xin 1 câu là "Vẽ theo mẫu". */
export const GRID_COPY_SHARE = 0.2;

/** k ô liền nhau (mỗi ô mới kề một ô đã chọn) trong lưới cols×rows — hình gọn, dễ nhìn hơn ô rải rác. */
function blob(rng: Rng, cols: number, rows: number, k: number): [number, number][] {
  const start: [number, number] = [randInt(rng, 0, rows - 1), randInt(rng, 0, cols - 1)];
  const picked = new Map<string, [number, number]>([[start.join(","), start]]);
  for (let tries = 0; picked.size < k && tries < 200; tries++) {
    const [r, c] = shuffle(rng, [...picked.values()])[0]!;
    const [dr, dc] = shuffle(rng, [[0, 1], [1, 0], [0, -1], [-1, 0]] as const)[0]!;
    const n: [number, number] = [r + dr, c + dc];
    if (n[0] >= 0 && n[0] < rows && n[1] >= 0 && n[1] < cols) picked.set(n.join(","), n);
  }
  return [...picked.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

/**
 * Vẽ theo mẫu. Mầm: lưới 3×3, 2–5 ô. Chồi: 4×4, 4–8 ô. Tán: đối xứng — lưới 4–6 cột, nửa trái có 3–7 ô, bé tô nửa phải.
 */
export function gridCopyItem(skillId: string, tier: Tier, d: Difficulty, rng: Rng): Item {
  const base = { skillId, tier, difficulty: d, minigame: "grid-copy" as const, promptLang: "vi-VN" as const };
  if (tier === "tan") {
    const cols = d <= 2 ? 4 : 6;
    const rows = d <= 1 ? 3 : d <= 3 ? 4 : 5;
    const cells = blob(rng, cols / 2, rows, Math.min(rows * (cols / 2) - 1, 2 + d));
    return {
      ...base,
      id: `${skillId}:tan:mirror:${cols}x${rows}:${cells.map((c) => c.join(".")).join("-")}`,
      prompt: "Vẽ nốt nửa bên phải để được hình đối xứng qua đường đỏ nhé! Chạm ô để tô, chạm lại để bỏ.",
      hints: [
        "Đường đỏ là trục đối xứng: gấp đôi theo đường đỏ thì hai nửa chồng khít lên nhau.",
        "Ô sát trục bên trái thì tô ô sát trục bên phải; ô cách trục 2 ô thì bên phải cũng cách trục 2 ô.",
        "Làm từng hàng: đếm xem mỗi ô màu cách đường đỏ mấy ô, rồi tô ô cách đúng bấy nhiêu ở bên phải.",
      ],
      payload: { cols, rows, cells, mirror: true },
    };
  }
  const size = tier === "mam" ? 3 : 4;
  const k = tier === "mam" ? Math.min(5, 1 + d) : Math.min(8, 3 + d);
  const cells = blob(rng, size, size, k);
  return {
    ...base,
    id: `${skillId}:${tier}:copy:${cells.map((c) => c.join(".")).join("-")}`,
    prompt: "Tô các ô ở lưới của em cho giống hệt hình mẫu nhé!",
    hints: [
      "Nhìn hình mẫu: ô màu nằm ở hàng nào, cột nào?",
      "Làm từng hàng một: hàng trên cùng của mẫu có mấy ô màu, ở đâu?",
      "Đếm từ góc trên bên trái: xuống mấy hàng, sang mấy cột thì tới ô màu. Tô đủ rồi bấm Xong.",
    ],
    payload: { cols: size, rows: size, cells },
  };
}
