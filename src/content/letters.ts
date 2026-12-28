/**
 * Nét chữ thường cho trò Tô chữ (`trace-letter`). Mỗi chữ là vài nét, mỗi nét là một đường SVG
 * chỉ dùng lệnh tuyệt đối M, L, C trong khung `LETTER_BOX` (dòng kẻ: đầu chữ cao 20, đầu chữ thấp 60,
 * chân chữ 110, đuôi chữ dưới dòng tới 138). Thứ tự nét = thứ tự bé nên tô.
 */
export type Point = { x: number; y: number };

export const LETTER_BOX = { width: 100, height: 140 } as const;
/** Ngón tay đi qua cách điểm mốc không quá chừng này (đơn vị khung) thì tính là đã tô. */
export const HIT_RADIUS = 11;
/** Tô được chừng này phần điểm mốc thì xong chữ. */
export const TRACE_DONE = 0.85;
const STEP = 6;

const O = "M50 60 C 34 60, 28 74, 28 85 C 28 98, 36 110, 50 110 C 64 110, 72 98, 72 85 C 72 72, 64 60, 50 60";
const BOWL = "M68 72 C 62 62, 54 60, 48 60 C 34 60, 28 74, 28 85 C 28 98, 36 110, 48 110 C 56 110, 64 106, 68 98";
const BOWL_R = "M32 72 C 38 62, 46 60, 52 60 C 66 60, 72 74, 72 85 C 72 98, 64 110, 52 110 C 44 110, 36 106, 32 98";
const HAT = "M38 50 L50 38 L62 50";
const BREVE = "M38 40 C 40 52, 60 52, 62 40";
const E = "M30 86 L70 86 C 70 70, 62 60, 50 60 C 36 60, 28 72, 28 86 C 28 100, 38 110, 52 110 C 60 110, 66 106, 70 100";
const ARCH = (x1: number, x2: number) => `M${x1} 80 C ${x1 + 4} 64, ${x2 - 4} 60, ${x2} 74 L${x2} 110`;
const U = "M30 60 L30 94 C 30 106, 40 111, 50 111 C 60 111, 70 104, 70 92";

export const LETTER_STROKES: Record<string, string[]> = {
  a: [BOWL, "M70 60 L70 110"],
  ă: [BOWL, "M70 60 L70 110", BREVE],
  â: [BOWL, "M70 60 L70 110", HAT],
  b: ["M30 20 L30 110", BOWL_R],
  c: [BOWL],
  d: [BOWL, "M70 20 L70 110"],
  đ: [BOWL, "M70 20 L70 110", "M56 38 L84 38"],
  e: [E],
  ê: [E, HAT],
  g: [BOWL, "M70 60 L70 118 C 70 134, 60 138, 50 138 C 42 138, 36 135, 32 130"],
  h: ["M30 20 L30 110", ARCH(30, 70)],
  i: ["M50 60 L50 110", "M50 40 L50 46"],
  k: ["M32 20 L32 110", "M68 60 L32 90", "M44 80 L70 110"],
  l: ["M50 20 L50 110"],
  m: ["M22 60 L22 110", ARCH(22, 50), ARCH(50, 78)],
  n: ["M30 60 L30 110", ARCH(30, 70)],
  o: [O],
  ô: [O, HAT],
  ơ: [O, "M70 68 C 78 66, 84 60, 82 52"],
  p: ["M30 60 L30 138", BOWL_R],
  q: [BOWL, "M70 60 L70 138"],
  r: ["M36 60 L36 110", "M36 82 C 42 66, 56 60, 68 64"],
  s: ["M68 68 C 62 58, 34 56, 34 72 C 34 86, 66 84, 66 98 C 66 114, 38 114, 30 102"],
  t: ["M48 30 L48 100 C 48 108, 54 112, 66 106", "M32 60 L66 60"],
  u: [U, "M70 60 L70 110"],
  ư: [U, "M70 60 L70 110", "M70 60 C 78 58, 84 52, 82 44"],
  v: ["M28 60 L50 110 L72 60"],
  x: ["M30 60 L70 110", "M70 60 L30 110"],
  y: ["M28 60 L50 108", "M72 60 L44 136"],
};

/** Bảng chữ cái tiếng Việt (29 chữ) theo thứ tự bé học. */
export const TRACE_LETTERS = Object.keys(LETTER_STROKES);

const round = (p: Point): Point => ({ x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100 });

function cubic(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

/** Đường gấp khúc mịn của một nét (M, L, C tuyệt đối). */
function polyline(d: string): Point[] {
  const tokens = d.match(/[MLC]|-?\d+(?:\.\d+)?/g) ?? [];
  const pts: Point[] = [];
  let cmd = "";
  let i = 0;
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    if (/[MLC]/.test(tokens[i]!)) cmd = tokens[i++]!;
    if (cmd === "M" || cmd === "L") pts.push({ x: num(), y: num() });
    else if (cmd === "C") {
      const p0 = pts.at(-1)!;
      const p1 = { x: num(), y: num() };
      const p2 = { x: num(), y: num() };
      const p3 = { x: num(), y: num() };
      for (let k = 1; k <= 32; k++) pts.push(cubic(p0, p1, p2, p3, k / 32));
    } else i++;
  }
  return pts;
}

/** Điểm cách đều nhau `step` dọc theo nét, có cả điểm đầu và điểm cuối. */
export function samplePath(d: string, step = STEP): Point[] {
  const line = polyline(d);
  if (!line.length) return [];
  const out: Point[] = [round(line[0]!)];
  let next = step;
  let walked = 0;
  for (let k = 1; k < line.length; k++) {
    const a = line[k - 1]!;
    const b = line[k]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    while (len > 0 && walked + len >= next - 1e-9) {
      const t = (next - walked) / len;
      out.push(round({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }));
      next += step;
    }
    walked += len;
  }
  const end = round(line.at(-1)!);
  const last = out.at(-1)!;
  if (Math.hypot(end.x - last.x, end.y - last.y) > 0.01) out.push(end);
  return out;
}

/** Điểm mốc của từng nét của chữ. */
export function letterCheckpoints(letter: string): Point[][] {
  return (LETTER_STROKES[letter] ?? []).map((d) => samplePath(d));
}

/** Phần điểm mốc (0–1) mà các điểm ngón tay đã chạm qua. */
export function coverage(strokes: Point[][], touched: Point[]): number {
  const all = strokes.flat();
  if (!all.length) return 0;
  const hit = all.filter((c) => touched.some((p) => Math.hypot(p.x - c.x, p.y - c.y) <= HIT_RADIUS)).length;
  return hit / all.length;
}
