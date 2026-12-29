/** Đường an toàn: bản đồ ô vuông. Mỗi ô một kí tự — `.` vỉa hè, `Z` vạch kẻ đường, `R` lòng đường, `W` nước, `X` công trường. */
export type Cell = readonly [number, number];

export const SAFE_CELLS = new Set([".", "Z"]);
export const PATH_CHARS = /^[.ZRWX]+$/;

/** Lỗi khi bước vào ô này (null = an toàn). */
export function stepTag(ch: string): "path.road" | "path.hazard" | null {
  if (SAFE_CELLS.has(ch)) return null;
  return ch === "R" ? "path.road" : "path.hazard";
}

export const adjacent = (a: Cell, b: Cell) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;

/** Bước kế tiếp trên một đường an toàn ngắn nhất từ `from` tới `goal` (null nếu đã tới hoặc không có đường). */
export function nextSafeStep(rows: readonly string[], from: Cell, goal: Cell): Cell | null {
  const key = (c: Cell) => `${c[0]}-${c[1]}`;
  if (key(from) === key(goal)) return null;
  // Tìm ngược từ đích để biết ngay bước đầu tiên.
  const dist = new Map<string, number>([[key(goal), 0]]);
  const queue: Cell[] = [goal];
  while (queue.length) {
    const c = queue.shift()!;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      const n: Cell = [c[0] + dr, c[1] + dc];
      const ch = rows[n[0]]?.[n[1]];
      if (ch === undefined || !SAFE_CELLS.has(ch) || dist.has(key(n))) continue;
      dist.set(key(n), dist.get(key(c))! + 1);
      queue.push(n);
    }
  }
  const here = dist.get(key(from));
  if (here === undefined) return null;
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
    const n: Cell = [from[0] + dr, from[1] + dc];
    if (dist.get(key(n)) === here - 1) return n;
  }
  return null;
}
