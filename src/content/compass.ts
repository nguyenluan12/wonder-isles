/**
 * Phương hướng trên bản đồ: Bắc ở trên, Nam ở dưới, Đông bên phải, Tây bên trái. Ô bản đồ là [hàng, cột], hàng 0 ở trên cùng.
 */
export type Dir = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";
export type Cell = readonly [number, number];

export const DIRS: Record<Dir, { vi: string; dr: number; dc: number; arrow: string }> = {
  n: { vi: "Bắc", dr: -1, dc: 0, arrow: "↑" },
  ne: { vi: "Đông Bắc", dr: -1, dc: 1, arrow: "↗" },
  e: { vi: "Đông", dr: 0, dc: 1, arrow: "→" },
  se: { vi: "Đông Nam", dr: 1, dc: 1, arrow: "↘" },
  s: { vi: "Nam", dr: 1, dc: 0, arrow: "↓" },
  sw: { vi: "Tây Nam", dr: 1, dc: -1, arrow: "↙" },
  w: { vi: "Tây", dr: 0, dc: -1, arrow: "←" },
  nw: { vi: "Tây Bắc", dr: -1, dc: -1, arrow: "↖" },
};
export const STRAIGHT: readonly Dir[] = ["n", "e", "s", "w"];
export const ALL_DIRS: readonly Dir[] = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];

/** `to` nằm ở phía nào của `from` (theo dấu của độ lệch hàng/cột); trùng ô → null. */
export function directionOf(from: Cell, to: Cell): Dir | null {
  const dr = Math.sign(to[0] - from[0]);
  const dc = Math.sign(to[1] - from[1]);
  if (dr === 0 && dc === 0) return null;
  return ALL_DIRS.find((d) => DIRS[d].dr === dr && DIRS[d].dc === dc)!;
}

export const opposite = (d: Dir): Dir => ALL_DIRS[(ALL_DIRS.indexOf(d) + 4) % 8]!;

/** Đi lần lượt từng chặng; ra khỏi bản đồ (kể cả giữa đường) → null. */
export function walkTo(from: Cell, steps: readonly { dir: Dir; n: number }[], cols: number, rows: number): [number, number] | null {
  let [r, c] = from;
  for (const s of steps) {
    r += DIRS[s.dir].dr * s.n;
    c += DIRS[s.dir].dc * s.n;
    if (r < 0 || c < 0 || r >= rows || c >= cols) return null;
  }
  return [r, c];
}

/** "2 ô về phía Bắc rồi 1 ô về phía Đông". */
export const stepsPhrase = (steps: readonly { dir: Dir; n: number }[]) => steps.map((s) => `${s.n} ô về phía ${DIRS[s.dir].vi}`).join(" rồi ");

/** Hình cho một nơi theo tên (câu tự soạn): "nhà em" → nhà, "chợ Bến Thành" → chợ… Không đoán được → cây. */
const PLACE_WORDS: [RegExp, string][] = [
  [/^nhà/u, "place-home"],
  [/trường/u, "school"],
  [/chợ/u, "place-market"],
  [/bệnh viện|trạm y tế/u, "hospital"],
  [/bưu điện/u, "post-office"],
  [/thư viện/u, "library"],
  [/cửa hàng|siêu thị|tiệm/u, "store"],
  [/công viên|sân chơi/u, "place-park"],
  [/chùa|đền|đình/u, "place-pagoda"],
  [/hồ|ao/u, "place-pond"],
];
export const PLACE_FALLBACK_ASSET = "tree";
export const placeAsset = (name: string) => PLACE_WORDS.find(([re]) => re.test(name.trim().toLocaleLowerCase("vi")))?.[1] ?? PLACE_FALLBACK_ASSET;
export const DIR_WORDS: Record<string, "n" | "e" | "s" | "w"> = { bắc: "n", đông: "e", nam: "s", tây: "w" };
