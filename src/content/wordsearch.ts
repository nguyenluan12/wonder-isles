/** "Tìm chữ": bảng chữ, từ nằm ngang (`r`) hoặc dọc (`d`). Logic thuần — plugin, schema, bộ dựng bảng dùng chung. */
import { pick, shuffle, type Rng } from "../lib/random";

export type Cell = [number, number];
export type HiddenWord = { text: string; at: Cell; dir: "r" | "d" };

/** Các chữ của một từ, viết hoa; chữ có dấu tiếng Việt giữ nguyên một ô ("mèo" → M È O). Bỏ khoảng trắng, gạch nối. */
export const letters = (word: string) => [...word.normalize("NFC").toLocaleUpperCase("vi").replace(/[\s-]/g, "")];

/** Các ô từ `a` tới `b` trên một hàng hoặc một cột (cả hai chiều), hoặc null nếu không thẳng hàng. */
export function cellsOf(a: Cell, b: Cell): Cell[] | null {
  if (a[0] !== b[0] && a[1] !== b[1]) return null;
  const n = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
  const dr = Math.sign(b[0] - a[0]);
  const dc = Math.sign(b[1] - a[1]);
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + dr * i, a[1] + dc * i] as Cell);
}

/** Chữ đọc được từ ô `a` tới ô `b`, hoặc null. */
export function wordAt(grid: string[][], a: Cell, b: Cell): string | null {
  const cells = cellsOf(a, b);
  return cells ? cells.map(([r, c]) => grid[r]?.[c] ?? "").join("") : null;
}

/** Giấu các từ (ngang hoặc dọc, không đè sai chữ) rồi điền chữ ngẫu nhiên từ `alphabet`. Không giấu được thì null. */
export function buildWordSearch(rng: Rng, words: string[], cols: number, rows: number, alphabet: string): { grid: string[][]; words: HiddenWord[] } | null {
  for (let attempt = 0; attempt < 60; attempt++) {
    const grid: (string | null)[][] = Array.from({ length: rows }, () => Array<string | null>(cols).fill(null));
    const placed: HiddenWord[] = [];
    let ok = true;
    for (const text of [...words].sort((a, b) => letters(b).length - letters(a).length)) {
      const ls = letters(text);
      const spots: HiddenWord[] = [];
      for (const dir of ["r", "d"] as const)
        for (let r = 0; r < rows; r++)
          for (let c = 0; c < cols; c++) {
            const fits = ls.every((ch, i) => {
              const [rr, cc] = dir === "r" ? [r, c + i] : [r + i, c];
              return rr < rows && cc < cols && (grid[rr]![cc] === null || grid[rr]![cc] === ch);
            });
            if (fits) spots.push({ text, at: [r, c], dir });
          }
      if (!spots.length) {
        ok = false;
        break;
      }
      const w = pick(rng, shuffle(rng, spots));
      ls.forEach((ch, i) => {
        const [rr, cc] = w.dir === "r" ? [w.at[0], w.at[1] + i] : [w.at[0] + i, w.at[1]];
        grid[rr]![cc] = ch;
      });
      placed.push(w);
    }
    if (!ok) continue;
    const abc = [...alphabet];
    return { grid: grid.map((row) => row.map((ch) => ch ?? pick(rng, abc))), words: words.map((t) => placed.find((p) => p.text === t)!) };
  }
  return null;
}
