import { shortestPath, type Cell, type CodeMap } from "../../content/codepath";
import type { Difficulty, Item, Tier } from "../../content/types";
import { randInt, type Rng } from "../../lib/random";

/** Phần câu Tìm quy luật của Chồi/Tán (khi xin 1 câu) là "Lập trình đường đi". */
export const CODE_SHARE = 0.2;

/** Mức (Tán +1): cỡ bản đồ, số đá, độ dài đường ngắn nhất. */
const LEVELS: { cols: number; rows: number; stones: [number, number]; len: [number, number] }[] = [
  { cols: 3, rows: 3, stones: [0, 0], len: [2, 3] },
  { cols: 4, rows: 3, stones: [1, 2], len: [3, 4] },
  { cols: 4, rows: 4, stones: [2, 3], len: [4, 5] },
  { cols: 5, rows: 4, stones: [3, 4], len: [5, 6] },
  { cols: 5, rows: 5, stones: [4, 6], len: [6, 8] },
];

/** Thỏ, cà rốt và vài tảng đá; đường ngắn nhất dài vừa mức; được dư 2 bước để bé thử đường vòng. */
export function codePathItem(skillId: string, tier: Tier, d: Difficulty, rng: Rng): Item {
  const L = LEVELS[Math.min(4, d - 1 + (tier === "tan" ? 1 : 0))]!;
  const cell = (): Cell => [randInt(rng, 0, L.rows - 1), randInt(rng, 0, L.cols - 1)];
  let map: CodeMap = { cols: 3, rows: 3, start: [2, 0], goal: [0, 2], walls: [] };
  let len = 4;
  for (let tries = 0; tries < 400; tries++) {
    const start = cell();
    const goal = cell();
    const walls: Cell[] = [];
    const want = randInt(rng, L.stones[0], L.stones[1]);
    while (walls.length < want) {
      const w = cell();
      if ([start, goal, ...walls].some((x) => x[0] === w[0] && x[1] === w[1])) continue;
      walls.push(w);
    }
    const m = { cols: L.cols, rows: L.rows, start, goal, walls };
    const route = shortestPath(m, start);
    if (!route || route.length < L.len[0] || route.length > L.len[1]) continue;
    map = m;
    len = route.length;
    break;
  }
  const maxSteps = Math.min(10, len + 2);
  const at = ([r, c]: Cell) => `${r}${c}`;
  return {
    id: `${skillId}:${tier}:code:${L.cols}x${L.rows}:${at(map.start)}-${at(map.goal)}:${map.walls.map(at).join(".")}`,
    skillId,
    tier,
    difficulty: d,
    minigame: "code-path",
    prompt: "Lập trình cho thỏ: xếp các mũi tên rồi bấm Chạy để thỏ tới củ cà rốt — tránh tảng đá nhé!",
    promptLang: "vi-VN",
    hints: [
      "Đặt ngón tay lên thỏ, đi thử từng ô tới cà rốt rồi mới xếp mũi tên.",
      `Đường ngắn nhất cần ${len} bước. Mỗi mũi tên là đi 1 ô.`,
      "Chạm vào nút đang sáng nhé!",
    ],
    payload: { ...map, maxSteps },
  };
}
