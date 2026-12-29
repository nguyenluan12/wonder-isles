/** Dấu thanh tiếng Việt: tách, đọc và đặt dấu lên đúng nguyên âm của một tiếng. */
export const TONES = ["none", "sac", "huyen", "hoi", "nga", "nang"] as const;
export type Tone = (typeof TONES)[number];

const MARK: Record<Exclude<Tone, "none">, string> = { sac: "́", huyen: "̀", hoi: "̉", nga: "̃", nang: "̣" };
const TONE_OF_MARK = new Map(Object.entries(MARK).map(([t, m]) => [m, t as Tone]));
const TONE_MARKS = /[̣̀́̃̉]/g;


export function stripTone(word: string): string {
  return word.normalize("NFD").replace(TONE_MARKS, "").normalize("NFC");
}

export function toneOf(word: string): Tone {
  const m = word.normalize("NFD").match(TONE_MARKS);
  return m ? TONE_OF_MARK.get(m[0])! : "none";
}

const VOWELS = "aăâeêioôơuưy";
const HAT = "ăâêôơư";

/** Vị trí nguyên âm mang dấu (theo quy tắc mới: hoà, khoẻ, thuỷ). */
function toneIndex(base: string): number {
  const w = base.toLocaleLowerCase("vi");
  const isVowel = (i: number) => VOWELS.includes(w[i] ?? "");
  // "qu" và "gi" (trước nguyên âm khác) là phụ âm đầu.
  let start = 0;
  if (w.startsWith("qu")) start = 2;
  else if (w.startsWith("gi") && isVowel(2)) start = 2;
  let a = start;
  while (a < w.length && !isVowel(a)) a++;
  let b = a;
  while (b < w.length && isVowel(b)) b++;
  if (a >= w.length) {
    // "gì", "gỉ": chỉ có i của "gi".
    return w.startsWith("gi") ? 1 : -1;
  }
  const cluster = w.slice(a, b);
  if (cluster.includes("ươ")) return a + cluster.indexOf("ơ");
  for (let i = cluster.length - 1; i >= 0; i--) if (HAT.includes(cluster[i]!)) return a + i;
  if (cluster.length === 1) return a;
  if (b < w.length) return b - 1;
  if (cluster.length === 3) return a + 1;
  if (["oa", "oe", "uy"].includes(cluster)) return a + 1;
  return a;
}

/** "ca" + sắc → "cá". `base` không có dấu thanh. */
export function placeTone(base: string, tone: Tone): string {
  if (tone === "none") return base;
  const i = toneIndex(base);
  if (i < 0) return base;
  const chars = [...base.normalize("NFC")];
  chars[i] = `${chars[i]}${MARK[tone]}`;
  return chars.join("").normalize("NFC");
}

/** Chữ mẫu cho nút dấu: a á à ả ã ạ (chữ dựng sẵn, font nào cũng hiện đúng). */
export const toneGlyph = (t: Tone) => placeTone("a", t);
