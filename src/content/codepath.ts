/** "Lập trình đường đi": bản đồ lưới, các bước ↑ → ↓ ←, chạy chương trình, tìm đường ngắn nhất. Logic thuần, dùng chung plugin và bộ sinh. */
export type Cell = [number, number];
export type Dir = "u" | "r" | "d" | "l";
export const DIRS: Dir[] = ["u", "r", "d", "l"];
export const MOVE: Record<Dir, Cell> = { u: [-1, 0], r: [0, 1], d: [1, 0], l: [0, -1] };
export type CodeMap = { cols: number; rows: number; start: Cell; goal: Cell; walls: Cell[] };

const key = ([r, c]: Cell) => `${r}-${c}`;
const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
const open = (m: CodeMap, [r, c]: Cell) => r >= 0 && c >= 0 && r < m.rows && c < m.cols && !m.walls.some((w) => w[0] === r && w[1] === c);
const step = ([r, c]: Cell, d: Dir): Cell => [r + MOVE[d][0], c + MOVE[d][1]];

/** Đường ngắn nhất (BFS, thử theo thứ tự ↑ → ↓ ←) từ `from` tới đích, hoặc null nếu bị chặn. */
export function shortestPath(m: CodeMap, from: Cell): Dir[] | null {
  const prev = new Map<string, { at: Cell; dir: Dir } | null>([[key(from), null]]);
  const queue: Cell[] = [from];
  while (queue.length) {
    const at = queue.shift()!;
    if (same(at, m.goal)) {
      const route: Dir[] = [];
      for (let p = prev.get(key(at)); p; p = prev.get(key(p.at))) route.unshift(p.dir);
      return route;
    }
    for (const d of DIRS) {
      const to = step(at, d);
      if (!open(m, to) || prev.has(key(to))) continue;
      prev.set(key(to), { at, dir: d });
      queue.push(to);
    }
  }
  return null;
}

/**
 * Chạy chương trình: `path` là các ô đã đứng (gồm ô xuất phát); `crash` là chỉ số bước đâm vào đá/mép (không đi được);
 * tới đích thì dừng luôn (`reached`).
 */
export function runProgram(m: CodeMap, program: Dir[]): { path: Cell[]; crash: number | null; reached: boolean } {
  const path: Cell[] = [m.start];
  for (let i = 0; i < program.length; i++) {
    const to = step(path[path.length - 1]!, program[i]!);
    if (!open(m, to)) return { path, crash: i, reached: false };
    path.push(to);
    if (same(to, m.goal)) return { path, crash: null, reached: true };
  }
  return { path, crash: null, reached: false };
}

/** Việc nên làm tiếp (gợi ý bậc 3, E2E): một mũi tên, "back" (bỏ bước cuối) hay "run" (bấm Chạy). */
export function nextMove(m: CodeMap, program: Dir[], maxSteps: number): Dir | "back" | "run" {
  const r = runProgram(m, program);
  if (r.reached) return "run";
  if (r.crash !== null || program.length >= maxSteps) return "back";
  const route = shortestPath(m, r.path[r.path.length - 1]!);
  if (!route || program.length + route.length > maxSteps) return "back";
  return route[0]!;
}
