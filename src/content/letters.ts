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
const CAP_A = "M24 110 L50 20 L76 110";
const CAP_C = "M74 34 C 66 22, 58 20, 50 20 C 34 20, 26 44, 26 65 C 26 88, 34 110, 50 110 C 60 110, 68 104, 74 96";
const CAP_D = "M30 20 L46 20 C 66 20, 74 42, 74 65 C 74 88, 66 110, 46 110 L30 110";
const CAP_E = "M68 20 L30 20 L30 110 L70 110";
const CAP_O = "M50 20 C 32 20, 26 44, 26 65 C 26 86, 32 110, 50 110 C 68 110, 74 86, 74 65 C 74 44, 68 20, 50 20";
const CAP_P = "M30 20 L50 20 C 66 20, 72 32, 72 44 C 72 56, 66 68, 50 68 L30 68";
const CAP_U = "M28 20 L28 84 C 28 102, 38 110, 50 110 C 62 110, 72 102, 72 84 L72 20";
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
  // Bốn chữ tiếng Anh không có trong bảng chữ cái tiếng Việt.
  f: ["M66 26 C 60 18, 44 18, 44 34 L44 110", "M30 60 L62 60"],
  j: ["M56 60 L56 124 C 56 136, 46 140, 34 132", "M56 40 L56 46"],
  w: ["M20 60 L34 110 L50 70 L66 110 L80 60"],
  z: ["M30 60 L70 60 L30 110 L72 110"],
  // Chữ hoa cao từ dòng 20 tới dòng 110; dấu mũ, dấu trăng, móc nằm trên dòng 20.
  A: [CAP_A, "M34 76 L66 76"],
  Ă: [CAP_A, "M34 76 L66 76", "M38 4 C 40 16, 60 16, 62 4"],
  Â: [CAP_A, "M34 76 L66 76", "M38 13 L50 3 L62 13"],
  B: ["M30 20 L30 110", "M30 20 L50 20 C 64 20, 70 30, 70 41 C 70 52, 62 62, 48 62 L30 62", "M48 62 C 66 62, 74 72, 74 86 C 74 100, 66 110, 50 110 L30 110"],
  C: [CAP_C],
  D: ["M30 20 L30 110", CAP_D],
  Đ: ["M30 20 L30 110", CAP_D, "M18 65 L44 65"],
  E: [CAP_E, "M30 65 L62 65"],
  Ê: [CAP_E, "M30 65 L62 65", "M38 13 L50 3 L62 13"],
  G: ["M74 34 C 66 22, 58 20, 50 20 C 34 20, 26 44, 26 65 C 26 88, 34 110, 50 110 C 64 110, 74 100, 74 84 L74 68 L54 68"],
  H: ["M28 20 L28 110", "M72 20 L72 110", "M28 65 L72 65"],
  I: ["M50 20 L50 110", "M36 20 L64 20", "M36 110 L64 110"],
  K: ["M30 20 L30 110", "M72 20 L30 72", "M44 58 L74 110"],
  L: ["M32 20 L32 110 L70 110"],
  M: ["M22 110 L22 20 L50 80 L78 20 L78 110"],
  N: ["M28 110 L28 20 L72 110 L72 20"],
  O: [CAP_O],
  Ô: [CAP_O, "M38 13 L50 3 L62 13"],
  Ơ: [CAP_O, "M68 30 C 78 28, 84 22, 82 12"],
  P: ["M30 20 L30 110", CAP_P],
  Q: [CAP_O, "M56 92 L76 114"],
  R: ["M30 20 L30 110", CAP_P, "M50 68 L74 110"],
  S: ["M70 32 C 64 22, 56 20, 50 20 C 36 20, 30 30, 30 40 C 30 56, 70 58, 70 84 C 70 100, 60 110, 48 110 C 38 110, 30 104, 28 96"],
  T: ["M24 20 L76 20", "M50 20 L50 110"],
  U: [CAP_U],
  Ư: [CAP_U, "M72 20 C 80 18, 86 12, 84 4"],
  V: ["M24 20 L50 110 L76 20"],
  X: ["M26 20 L74 110", "M74 20 L26 110"],
  Y: ["M26 20 L50 64 L74 20", "M50 64 L50 110"],
  // Bốn chữ hoa tiếng Anh.
  F: ["M32 20 L32 110", "M32 20 L70 20", "M32 62 L62 62"],
  J: ["M64 20 L64 86 C 64 104, 54 110, 44 110 C 34 110, 28 102, 27 92"],
  W: ["M18 20 L32 110 L50 46 L68 110 L82 20"],
  Z: ["M28 20 L72 20 L28 110 L74 110"],
  // Chữ số cao từ dòng 20 tới dòng 110.
  "0": ["M50 20 C 32 20, 28 44, 28 65 C 28 86, 32 110, 50 110 C 68 110, 72 86, 72 65 C 72 44, 68 20, 50 20"],
  "1": ["M34 38 L54 20 L54 110"],
  "2": ["M30 40 C 32 26, 42 20, 52 20 C 64 20, 72 30, 72 42 C 72 60, 50 78, 30 110 L74 110"],
  "3": ["M30 32 C 38 20, 66 16, 68 38 C 70 54, 56 62, 46 62 C 60 62, 74 70, 72 88 C 70 110, 40 114, 28 100"],
  "4": ["M58 20 L26 82 L78 82", "M60 54 L60 110"],
  "5": ["M34 20 L70 20", "M34 20 L32 60 C 42 52, 70 52, 72 78 C 74 104, 46 114, 28 100"],
  "6": ["M66 26 C 58 18, 30 20, 28 66 C 26 100, 40 110, 50 110 C 64 110, 72 98, 72 84 C 72 70, 62 60, 50 60 C 40 60, 30 68, 29 80"],
  "7": ["M28 20 L72 20 L42 110"],
  "8": ["M50 62 C 36 62, 30 52, 30 41 C 30 28, 40 20, 50 20 C 60 20, 70 28, 70 41 C 70 52, 64 62, 50 62 C 36 62, 28 74, 28 86 C 28 100, 38 110, 50 110 C 62 110, 72 100, 72 86 C 72 74, 64 62, 50 62"],
  "9": ["M71 44 C 70 30, 62 20, 50 20 C 38 20, 29 30, 29 42 C 29 56, 40 64, 50 64 C 60 64, 70 58, 71 44 L71 110"],
};

/** Bảng chữ cái tiếng Việt (29 chữ) theo thứ tự bé học. */
export const TRACE_ENGLISH_EXTRA = ["f", "j", "w", "z"];
/** Bốn chữ hoa tiếng Anh tương ứng. */
export const TRACE_ENGLISH_UPPER = ["F", "J", "W", "Z"];
export const TRACE_LETTERS = Object.keys(LETTER_STROKES).filter((k) => !/\d/.test(k) && k === k.toLowerCase() && !TRACE_ENGLISH_EXTRA.includes(k));
/** 29 chữ hoa tiếng Việt, cùng thứ tự với `TRACE_LETTERS`. */
export const TRACE_UPPER = TRACE_LETTERS.map((l) => l.toLocaleUpperCase("vi"));
/** Mười chữ số 0–9. */
export const TRACE_DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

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
