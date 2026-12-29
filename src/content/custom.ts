import { z } from "zod";
import { findDay, shiftPhrase, weekdayOf, WEEKDAYS } from "./calendar";
import { DIR_WORDS, DIRS, directionOf, placeAsset, stepsPhrase, walkTo } from "./compass";
import { hashString, mulberry32, shuffle } from "../lib/random";
import { SPOT_GLYPH_THEMES, SPOT_THEME_IDS, SPOT_THEMES, spotPictures, type SpotTheme } from "./spot";
import { shortestPath } from "./codepath";
import { buildWordSearch, letters } from "./wordsearch";
import { RULER_MAX_CM } from "./payloads";
import { RULER_THINGS, rulerHints, rulerPrompt, rulerThing, rulerWrongValues } from "./ruler";
import { clockHints, clockOk, clockPrompt } from "./clock";
import { LETTER_STROKES } from "./letters";
import { moneyText, payWith, VN_NOTES } from "./money";
import { fractionHints, fractionOk, fractionPrompt, type FractionTask } from "./fraction";
import { balanceSet } from "./balance";
import { shapeList, shapePicture, sparesFor } from "./shapes";
import { nextSafeStep, PATH_CHARS, SAFE_CELLS } from "./safepath";
import { AreaGridPayloadSchema, BodyMapPayloadSchema, CalendarReadPayloadSchema, CodePathPayloadSchema, CompassMapPayloadSchema, GridCopyPayloadSchema, PUNCT_MARKS, PunctuatePayloadSchema, ClapSyllablesPayloadSchema, PAINT_COLORS, PAINT_SHAPES, ShareEqualPayloadSchema, GRAPH_MAX, HundredChartPayloadSchema, ToneMarkPayloadSchema } from "./payloads";
import { toneOf, type Tone } from "./tones";
import { findBodyPart } from "./body";
import { PLACE_IDS, PLACES, SPOTS, type PlaceId, type Spot } from "./place";
import { lineHints, linePrompt, lineScaleFor, lineScaleOf, lineTargets } from "./numberline";
import { onScale, sameScale, scaleFor, THERMO_PROMPT, THERMO_SCALES, thermoContext, thermoHints, thermoWrongValues } from "./thermo";
import { TIERS, type Item, type Region, type SpeechLang, type SubjectModule, type Tier } from "./types";

/** Dạng câu tự soạn, mỗi dạng ứng với một mini-game có sẵn. */
export const CUSTOM_KINDS = ["choice", "truefalse", "number", "order", "pairs", "groups", "ruler", "thermo", "pattern", "clock", "money", "count", "trace", "line", "spell", "fraction", "pick", "balance", "build", "path", "chart", "body", "lab", "place", "tone", "graph", "area", "shadow", "map", "calendar", "share", "size", "spot", "code", "words", "frame", "copy", "punct", "clap", "paint"] as const;
/** Nhóm dạng câu trong Xưởng (để giáo viên dễ tìm). Mỗi dạng thuộc đúng một nhóm — có test kiểm. */
export const KIND_GROUPS: readonly { id: "basic" | "math" | "words" | "world"; kinds: readonly CustomKind[] }[] = [
  { id: "basic", kinds: ["choice", "truefalse", "number", "order", "pairs", "groups", "pick"] },
  { id: "math", kinds: ["count", "frame", "line", "chart", "pattern", "fraction", "build", "ruler", "thermo", "clock", "calendar", "money", "balance", "share", "size", "spot", "code", "copy", "graph", "area"] },
  { id: "words", kinds: ["trace", "spell", "tone", "clap", "paint", "words", "punct"] },
  { id: "world", kinds: ["path", "body", "lab", "place", "shadow", "map"] },
];
export type CustomKind = (typeof CUSTOM_KINDS)[number];

/**
 * Câu hỏi phụ huynh/giáo viên tự soạn.
 * - choice (mặc định): `answers[0]` là đáp án đúng, còn lại là phương án sai (2–4 phương án).
 * - truefalse: `answers = ["Đúng"]` hoặc `["Sai"]`.
 * - number: `answers = ["12"]` (số nguyên 0–9999, trẻ bấm bàn phím số).
 * - order: `answers` là các bước theo thứ tự đúng (2–6).
 * - pairs: `pairs` là 2–6 cặp cần nối.
 * - groups: `groups` là 2–3 nhóm, mỗi nhóm có tên và ít nhất 1 thẻ (cả câu 2–8 thẻ) — bé xếp thẻ vào nhóm.
 * - ruler: `ruler` là một vật (trong `RULER_THINGS`) đặt trên thước 15 cm — bé đọc độ dài; đáp án sai tự sinh.
 * - pattern: `answers` là cả dãy 4–10 ô (kể cả ô bị ẩn), `patternGap` là ô ẩn (không phải ô đầu) — bé chọn thứ còn thiếu.
 * - count: `count.counts` là số hình của 1–3 nhóm (tổng ≤ 10); bé chạm từng hình để đếm rồi chọn số. Hình là hình của câu hỏi (mặc định quả táo).
 * - pick: `pick.right` (≥ 2) và `pick.wrong` (≥ 1), tổng 3–8 thẻ chữ không trùng — bé chọn mọi thẻ đúng rồi bấm Xong; `image` là hình cảnh.
 * - paint: `paint` {things[2–6]{name, color|null, image?}} — tô màu theo lời; bảng màu = màu dùng + một màu nữa.
 * - clap: `clap` {text} + `image` tùy chọn — vỗ tay theo tiếng; tiếng Việt tách theo dấu cách, tiếng Anh theo "-" hoặc "·".
 * - punct: `punct` {text} — câu gõ đủ dấu; `splitPunct` tách chữ và dấu sau mỗi chữ, bảng dấu thêm một dấu dễ nhầm.
 * - copy: `copy` {cols, rows, cells [r,c] từ 0, mirror?} — vẽ theo mẫu; `mirror`: mẫu ở nửa trái, bé tô nửa phải đối xứng.
 * - frame: `frame` {given, target} + `image` tùy chọn (thay chấm bằng hình) — khung mười; target > 10 thì hai khung.
 * - words: `words` {list 2–5 từ, size 4–7, seed} — tìm chữ; bảng dựng cố định từ `seed` (`buildWordSearch`).
 * - code: `code` {cols, rows, start, goal, walls} — lập trình đường đi; được dư `CODE_SPARE` bước so với đường ngắn nhất.
 * - spot: `spot` {cols 2–5, rows 2–4, diffs 1–5, theme, seed} — tìm điểm khác nhau; tranh dựng cố định từ `seed` (`content/spot.ts`).
 * - size: `size` {count 3–5, order, tower?, name?} + `image` — xếp theo thứ tự lớn nhỏ (cỡ xáo theo `SIZE_SHUFFLES`).
 * - share: `share` {total, groups, name?} + `image` (mặc định kẹo) — chia đều; không chia hết thì phần dư để lại trong bát.
 * - calendar: `calendar` {year, month, ask: weekday {day} | shift {from, by} | find {weekday, last?}} — xem lịch.
 * - map: `map` {cols, rows, places[{name, at, image?}], ask: dir {from,to,eight?} | walk {from, steps}} — bản đồ phương hướng.
 * - shadow: `shadow` {sun: morning|noon|afternoon, ask?: shadow|sun} + `image` (mặc định cái cây) — bóng nắng.
 * - area: `area` {cols, rows, area, perimeter?} — tô hình chữ nhật có diện tích (và chu vi) cho trước trên lưới ô vuông.
 * - graph: `graph` {rows: 2–4 × {name, count 0–8, image?}} — biểu đồ tranh; hàng chưa có hình dùng một hình khối riêng.
 * - tone: `tone` {word: một tiếng có dấu} + `image` — đặt dấu thanh cho tiếng.
 * - place: `place` {name, place: table|chair|bed|box, where: on|under|beside|in} + `image` — đặt đồ vật đúng chỗ; câu tiếng Anh nói "Put the … under the table."
 * - lab: `lab` {lab: float|magnet|melt, name, yes, heat?} + `image` — thí nghiệm "đoán rồi xem": nổi/chìm, nam châm hút, tan chảy.
 * - body: `body` {parts: 1–4 mã bộ phận} — "Chạm vào …" trên hình bạn nhỏ; câu tiếng Anh (`lang`) thì "Touch your …".
 * - chart: `chart` {from, rows, find?: số cần tìm | skip?: {start, step}} — bảng số: tìm ô của số (ô trống gồm số đó và các ô quanh nó) hoặc tô số đếm thêm.
 * - path: `path` {rows, start, goal} như payload safe-path — bé đi từ nhà tới trường chỉ trên vỉa hè và vạch kẻ đường.
 * - build: `build` {picture: tên một bức trong `SHAPE_PICTURES`, spares 0–3 mảnh thừa} — bé ghép hình thành bức tranh.
 * - balance: `balance` {mass 1–5000, unit kg|g, weights 2–8 quả 1–2000, cân được đúng mass} — bé đặt quả cân cho cân thăng bằng; `image` là vật được cân (mặc định `BALANCE_THING`).
 * - fraction: `fraction` {parts ≤ 12, num/den phân số thực sự, parts là bội của den, shape circle|bar} — bé tô num/den của hình.
 * - spell: `spell.letters` là 2–8 thẻ theo thứ tự (mỗi thẻ 1–3 kí tự: chữ, âm ghép, nguyên âm có dấu), `spell.distractors` tối đa 4 thẻ nhiễu không trùng — bé chạm thẻ để ghép từ; `image` là hình gợi ý.
 * - line: `line` là một thang dựng sẵn (`LINE_SCALES`) và số cần tìm — một vạch không ghi số; bé chạm vạch đó trên tia số.
 * - trace: `trace.letter` là một chữ hoặc chữ số có nét trong `LETTER_STROKES` (29 chữ Việt thường và hoa, f j w z, 0–9) — bé kéo ngón tay tô theo nét.
 * - money: `money` là giá tiền + các tờ trong ví; bé chạm tờ tiền để trả đúng giá (hình câu hỏi là món hàng).
 * - clock: `clock` là giờ bé phải chỉnh trên đồng hồ (phút theo vạch 5); `both` = bé đặt cả hai kim (phút lẻ thì luôn cả hai).
 * - thermo: `thermo` là một thang dựng sẵn (`THERMO_SCALES`) và số độ cột đỏ dâng tới — bé đọc nhiệt kế; đáp án sai tự sinh.
 * `setId`/`setName`: thuộc bộ đề nào (không có = bộ mặc định của bố mẹ).
 */
export type CustomQuestion = {
  id: string;
  prompt: string;
  answers: string[];
  /** Khóa tài nguyên trong theme pack. */
  image?: string;
  kind?: CustomKind;
  /** `leftImage`/`rightImage`: hình của từng vế (tự thêm theo tên trong Xưởng). */
  pairs?: CustomPair[];
  /** `images[i]`: hình của thẻ `items[i]` (null = chỉ chữ) — để bé chưa biết đọc cũng xếp được. */
  groups?: CustomGroup[];
  /** Đọc thước: vật nào, đặt từ vạch nào, dài mấy cm. */
  ruler?: CustomRuler;
  /** Đọc nhiệt kế: thang nào, cột đỏ ở mấy độ, hình gợi ý (khóa trong `THERMO_CONTEXTS`). */
  thermo?: CustomThermo;
  /** Chỉnh đồng hồ: giờ cần chỉnh; `both` = bé đặt cả kim dài. */
  clock?: CustomClock;
  money?: CustomMoney;
  count?: CustomCount;
  trace?: CustomTrace;
  line?: CustomLine;
  spell?: CustomSpell;
  fraction?: FractionTask;
  pick?: CustomPick;
  balance?: CustomBalance;
  build?: CustomBuild;
  path?: CustomPath;
  chart?: CustomChart;
  body?: CustomBody;
  lab?: CustomLab;
  place?: CustomPlace;
  tone?: CustomTone;
  graph?: CustomGraph;
  area?: CustomArea;
  shadow?: CustomShadow;
  map?: CustomMap;
  calendar?: CustomCalendar;
  share?: CustomShare;
  size?: CustomSize;
  spot?: CustomSpot;
  code?: CustomCode;
  words?: CustomWords;
  frame?: CustomFrame;
  copy?: CustomCopy;
  punct?: CustomPunct;
  clap?: CustomClap;
  paint?: CustomPaint;
  /** Tìm quy luật: vị trí ô bị ẩn trong `answers`. */
  patternGap?: number;
  /** Tìm quy luật: hình cho từng ô (cùng thứ tự với `answers`; null = chỉ chữ) — tự gắn theo tên. */
  patternImages?: (string | null)[];
  setId?: string;
  setName?: string;
  /** Trắc nghiệm: hình cho từng đáp án (cùng thứ tự với `answers`; null = không hình). */
  answerImages?: (string | null)[];
  /** Trắc nghiệm: đáp án nào có hình thì chỉ hiện hình (bé chưa đọc được, học từ tiếng Anh). */
  pictureOnly?: boolean;
  /** Đoạn văn đọc hiểu hiện trên câu hỏi (trắc nghiệm, đúng/sai). */
  passage?: string;
  /** Câu bằng tiếng Anh: đọc đề, đoạn văn, các bước sắp xếp bằng giọng Anh (không có = tiếng Việt). */
  lang?: "en-US";
};

export type CustomPair = { left: string; right: string; leftImage?: string; rightImage?: string };
export type CustomGroup = { name: string; items: string[]; images?: (string | null)[] };
export type CustomRuler = { asset: string; start: number; length: number };
export type CustomThermo = { min: number; max: number; step: number; value: number; context?: string };
export type CustomClock = { hour: number; minute: number; both?: boolean };
export type CustomMoney = { price: number; notes: number[] };
export type CustomCount = { counts: number[] };
export type CustomTrace = { letter: string };
/** `goalAsset`: hình ở đích khi chép từ ngân hàng (bệnh viện, công viên…); mặc định trường học. */
export type PaintColorName = (typeof PAINT_COLORS)[number];
export type CustomPaint = { things: { name: string; color: PaintColorName | null; image?: string }[] };
/** Tên màu tiếng Việt (và tiếng Anh) → màu; dùng cho lời dặn và dòng dán. */
export const PAINT_VI: Record<PaintColorName, string> = { red: "đỏ", yellow: "vàng", blue: "xanh dương", green: "xanh lá", orange: "cam", purple: "tím", pink: "hồng", brown: "nâu", black: "đen", white: "trắng" };
const PAINT_WORDS: Record<string, PaintColorName> = {
  ...Object.fromEntries(Object.entries(PAINT_VI).map(([k, v]) => [v, k as PaintColorName])),
  ...Object.fromEntries(PAINT_COLORS.map((c) => [c, c])),
  "xanh da trời": "blue",
  "xanh nước biển": "blue",
  "xanh lục": "green",
};
/** Tên hình → hình vẽ để tô thẳng vào. */
const PAINT_SHAPE_NAMES: Record<string, (typeof PAINT_SHAPES)[number]> = {
  "hình tròn": "circle", "hình vuông": "square", "hình tam giác": "triangle", "hình chữ nhật": "rect", "hình ngôi sao": "star", "hình trái tim": "heart",
  circle: "circle", square: "square", triangle: "triangle", rectangle: "rect", star: "star", heart: "heart",
};
/** Hình thay thế khi đồ vật chưa có hình. */
const PAINT_FALLBACK = ["shape-circle", "shape-square", "shape-triangle", "star", "balloon", "ball"];
export const paintOk = (p: CustomPaint | undefined) =>
  !!p && p.things.length >= 2 && p.things.length <= 6 && p.things.every((x) => x.name.trim().length > 0 && x.name.trim().length <= 30) && p.things.some((x) => x.color !== null);
export function paintPrompt(p: CustomPaint, lang?: "en-US"): string {
  const parts = p.things.filter((x) => x.color).map((x) => [x.name.trim(), x.color!] as const);
  if (lang === "en-US") {
    const bits = parts.map(([n, c]) => `the ${n} ${c}`);
    return `Colour ${bits.length > 1 ? `${bits.slice(0, -1).join(", ")} and ${bits[bits.length - 1]}` : bits[0]}!`;
  }
  return `Tô ${parts.map(([n, c]) => `${n} màu ${PAINT_VI[c]}`).join(", ")} nhé!`;
}
const paintPalette = (p: CustomPaint): PaintColorName[] => {
  const used = PAINT_COLORS.filter((c) => p.things.some((x) => x.color === c));
  const extra = PAINT_COLORS.find((c) => !used.includes(c) && c !== "white" && c !== "black")!;
  return PAINT_COLORS.filter((c) => used.includes(c) || c === extra);
};
export type CustomClap = { text: string };
/** Các tiếng để vỗ: tách theo dấu cách, "-" hoặc "·". */
export const clapParts = (text: string) => text.split(/[\s\-·]+/u).filter(Boolean);
export const clapOk = (c: CustomClap | undefined) => !!c && ClapSyllablesPayloadSchema.safeParse({ parts: clapParts(c.text) }).success;
export const clapPrompt = (c: CustomClap) => `Nghe từ “${clapParts(c.text).join(" ")}” rồi vỗ tay mỗi tiếng một cái nhé!`;
export type CustomPunct = { text: string };
export const PUNCT_PROMPT = "Chọn dấu câu rồi chạm vào chỗ trống sau chữ để đặt dấu cho đúng nhé!";
type PunctMark = (typeof PUNCT_MARKS)[number];
/** Tách câu đủ dấu thành chữ và dấu đứng sau mỗi chữ; null nếu câu mở đầu bằng dấu hay có hai dấu liền nhau. */
export function splitPunct(text: string): { words: string[]; marks: (PunctMark | null)[] } | null {
  const words: string[] = [];
  const marks: (PunctMark | null)[] = [];
  for (const tok of text.match(/[^\s.,?!:]+|[.,?!:]/gu) ?? []) {
    if ((PUNCT_MARKS as readonly string[]).includes(tok)) {
      if (!marks.length || marks[marks.length - 1] !== null) return null;
      marks[marks.length - 1] = tok as PunctMark;
    } else {
      words.push(tok);
      marks.push(null);
    }
  }
  return { words, marks };
}
/** Bảng dấu: các dấu có trong câu (theo thứ tự chuẩn), thêm dấu chấm / chấm hỏi cho đủ 2 lựa chọn. */
const punctPalette = (marks: (PunctMark | null)[]) => {
  const used = PUNCT_MARKS.filter((m) => marks.includes(m));
  if (used.length >= 2) return used;
  const extra = PUNCT_MARKS.find((m) => !used.includes(m) && (m === "." || m === "?"))!;
  return PUNCT_MARKS.filter((m) => used.includes(m) || m === extra);
};
const punctPayload = (p: CustomPunct) => {
  const s = splitPunct(p.text);
  return s ? { words: s.words, marks: s.marks, palette: punctPalette(s.marks) } : null;
};
export const punctOk = (p: CustomPunct | undefined) => {
  const pl = p ? punctPayload(p) : null;
  return !!pl && PunctuatePayloadSchema.safeParse(pl).success;
};
export type CustomCopy = { cols: number; rows: number; cells: [number, number][]; mirror?: true };
export const COPY_PROMPT = "Tô các ô ở lưới của em cho giống hệt hình mẫu nhé!";
export const MIRROR_PROMPT = "Vẽ nốt nửa bên phải để được hình đối xứng qua đường đỏ nhé!";
export const copyOk = (c: CustomCopy | undefined) => !!c && GridCopyPayloadSchema.safeParse({ cols: c.cols, rows: c.rows, cells: c.cells, ...(c.mirror ? { mirror: true } : {}) }).success;
/** `take`: phép trừ — có sẵn `given` chấm, bé gạch bớt còn `target`. */
export type CustomFrame = { given: number; target: number; take?: true };
export const frameOk = (f: CustomFrame | undefined) =>
  !!f && Number.isInteger(f.given) && Number.isInteger(f.target) && (f.take ? f.target >= 0 && f.target < f.given && f.given <= 20 : f.given >= 0 && f.given < f.target && f.target <= 20);
export const framePrompt = (f: CustomFrame) =>
  f.take
    ? `${f.given} − ${f.given - f.target} = ? Có ${f.given} chấm. Chạm vào chấm để gạch bớt ${f.given - f.target} chấm${f.given > 10 && f.target < 10 ? " — gạch hết khung sau rồi gạch tiếp ở khung đầu" : ""}.`
    : f.given === 0
    ? `Đặt ${f.target} chấm vào khung nhé! Chạm vào ô trống, mỗi ô một chấm.`
    : f.target === 10
      ? `Khung có ${f.given} chấm. Thêm chấm cho đủ 10 nhé!`
      : `${f.given} + ${f.target - f.given} = ? Khung có ${f.given} chấm. Thêm ${f.target - f.given} chấm nữa${f.target > 10 ? " — lấp đầy khung đầu rồi sang khung sau" : ""}.`;
export type CustomWords = { list: string[]; size: number; seed: number };
export const WORDS_PROMPT = "Tìm các từ trốn trong bảng chữ: chạm chữ đầu rồi chữ cuối của mỗi từ (nằm ngang hoặc dọc) nhé!";
/** Chữ điền vào ô trống: tiếng Anh A–Z; tiếng Việt có cả chữ có dấu để không lộ từ. */
const WS_ABC_EN = "ABCDEFGHIJKLMNOPRSTUVWY";
const WS_ABC_VI = "ABCDEGHIKLMNOPQRSTUVXYĂÂĐÊÔƠƯÀÁẢẠÈÉỊÍÒÓỎỌÙÚỤỜỚỞỂẾỘỐỨỪẰẤẬ";
/** Bảng vuông vừa từ dài nhất: ít nhất 5 ô, 6 ô khi có từ 4 từ trở lên. */
export const wordsSize = (list: string[]) => Math.min(7, Math.max(list.length >= 4 ? 6 : 5, ...list.map((w) => letters(w).length)));
const wordsGrid = (w: CustomWords, lang?: "en-US") => {
  const list = w.list.map((x) => x.trim()).filter(Boolean);
  if (list.length < 2 || list.length > 5 || w.size < 4 || w.size > 7) return null;
  if (list.some((x) => !/^\p{L}+$/u.test(x) || letters(x).length < 2 || letters(x).length > Math.min(7, w.size))) return null;
  if (new Set(list.map((x) => letters(x).join(""))).size !== list.length) return null;
  return buildWordSearch(mulberry32(w.seed), list, w.size, w.size, lang === "en-US" ? WS_ABC_EN : WS_ABC_VI);
};
export const wordsOk = (w: CustomWords | undefined, lang?: "en-US") => !!w && wordsGrid(w, lang) !== null;
export type CustomCode = { cols: number; rows: number; start: [number, number]; goal: [number, number]; walls: [number, number][]; scene?: "school" };
export const CODE_SCHOOL_PROMPT = "Chỉ đường cho bạn nhỏ tới trường: xếp các mũi tên rồi bấm Chạy — đi vòng qua hàng cây nhé!";
export const CODE_SCHOOL = { hero: "girl", goalAsset: "school", wallAsset: "tree" } as const;
/** Hình nhân vật / đích / vật cản theo cảnh (form, phiếu in). */
export const codeArt = (c: CustomCode) => (c.scene === "school" ? CODE_SCHOOL : { hero: "rabbit", goalAsset: "carrot", wallAsset: "stone" });
export const CODE_PROMPT = "Lập trình cho thỏ: xếp các mũi tên rồi bấm Chạy để thỏ tới củ cà rốt — tránh tảng đá nhé!";
export const CODE_SPARE = 2;
/** Số bước của đường ngắn nhất, hoặc null nếu không tới được. */
export const codeSteps = (c: CustomCode) => shortestPath(c, c.start)?.length ?? null;
const codePayload = (c: CustomCode) => ({ cols: c.cols, rows: c.rows, start: [...c.start] as [number, number], goal: [...c.goal] as [number, number], walls: c.walls.map((w) => [...w] as [number, number]), maxSteps: Math.min(10, (codeSteps(c) ?? 0) + CODE_SPARE), ...(c.scene === "school" ? CODE_SCHOOL : {}) });
export const codeOk = (c: CustomCode | undefined) => !!c && CodePathPayloadSchema.safeParse(codePayload(c)).success;
export type CustomSpot = { cols: number; rows: number; diffs: number; theme: SpotTheme; seed: number };
export const spotOk = (s: CustomSpot | undefined) =>
  !!s && s.cols >= 2 && s.cols <= 5 && s.rows >= 2 && s.rows <= 4 && s.diffs >= 1 && s.diffs <= Math.min(5, s.cols * s.rows) && SPOT_THEME_IDS.includes(s.theme);
export const spotPrompt = (diffs: number) => `Hai bức tranh có ${diffs} chỗ khác nhau. Chạm vào chỗ khác ở tranh bên phải nhé!`;
export type CustomSize = { count: number; order: "small-first" | "big-first"; tower?: boolean; name?: string };
/** Thứ tự cỡ cố định cho từng số vật — không bao giờ đã xếp sẵn (xuôi hay ngược). */
export const SIZE_SHUFFLES: Record<number, number[]> = { 3: [2, 3, 1], 4: [3, 1, 4, 2], 5: [2, 5, 3, 1, 4] };
const SIZE_FALLBACK = { asset: "teddy", name: "gấu bông" } as const;
const sizeName = (s: CustomSize) => (s.tower ? "tháp" : s.name?.trim() || SIZE_FALLBACK.name);
export const sizeOk = (s: CustomSize | undefined) => !!s && !!SIZE_SHUFFLES[s.count] && (s.order === "small-first" || s.order === "big-first");
export const sizePrompt = (s: CustomSize) => {
  const small = s.order === "small-first";
  return s.tower
    ? `Chạm vào các tháp từ ${small ? "thấp nhất đến cao nhất" : "cao nhất đến thấp nhất"} nhé!`
    : `Chạm vào các ${sizeName(s)} từ ${small ? "nhỏ nhất đến lớn nhất" : "lớn nhất đến nhỏ nhất"} nhé!`;
};
export type CustomShare = { total: number; groups: number; name?: string };
export const SHARE_FALLBACK = { asset: "candy", name: "cái kẹo" } as const;
const shareName = (s: CustomShare) => s.name?.trim() || SHARE_FALLBACK.name;
export const shareOk = (s: CustomShare | undefined) => !!s && ShareEqualPayloadSchema.safeParse({ thing: SHARE_FALLBACK, total: s.total, groups: s.groups, remainder: true }).success;
export const sharePrompt = (s: CustomShare) =>
  `Chia đều ${s.total} ${shareName(s)} cho ${s.groups} bạn nhé! Chạm vào đĩa của từng bạn để chia${s.total % s.groups ? ", phần không chia đều được thì để lại trong bát" : ""}, xong thì bấm Xong.`;
export type CustomCalendar = {
  year: number;
  month: number;
  ask: { kind: "weekday"; day: number } | { kind: "shift"; from: number; by: number } | { kind: "find"; weekday: number; last?: boolean };
};
export const calendarOk = (c: CustomCalendar | undefined) => !!c && CalendarReadPayloadSchema.safeParse(c).success;
export const calendarPrompt = (c: CustomCalendar) =>
  c.ask.kind === "weekday"
    ? `Xem lịch tháng ${c.month}: ngày ${c.ask.day} là thứ mấy? Chạm vào tên thứ ở hàng trên cùng.`
    : c.ask.kind === "shift"
      ? `Hôm nay là ngày ${c.ask.from}. ${shiftPhrase(c.ask.by)} là ngày nào? Chạm vào ngày đó trên lịch.`
      : `${WEEKDAYS[c.ask.weekday]} ${c.ask.last ? "cuối cùng" : "đầu tiên"} của tháng ${c.month} là ngày nào? Chạm vào ngày đó trên lịch.`;
export type CustomMap = {
  cols: number;
  rows: number;
  places: { name: string; at: [number, number]; image?: string }[];
  ask: { kind: "dir"; from: number; to: number; eight?: boolean } | { kind: "walk"; from: number; steps: { dir: "n" | "e" | "s" | "w"; n: number }[] };
};
export const MAP_PLACES_MAX = 6;
const mapPayload = (m: CustomMap) => ({
  cols: m.cols,
  rows: m.rows,
  places: m.places.map((p) => ({ asset: p.image ?? placeAsset(p.name), name: p.name.trim(), at: [p.at[0], p.at[1]] as [number, number] })),
  ask: m.ask,
});
export const mapOk = (m: CustomMap | undefined) => !!m && CompassMapPayloadSchema.safeParse(mapPayload(m)).success;
export const mapPrompt = (m: CustomMap) => {
  const name = (i: number) => m.places[i]?.name.trim() ?? "";
  return m.ask.kind === "dir"
    ? `Nhìn bản đồ: ${name(m.ask.to)} ở phía nào của ${name(m.ask.from)}?`
    : `Từ ${name(m.ask.from)}, đi ${stepsPhrase(m.ask.steps)}. Em đến ô nào? Chạm vào ô đó nhé!`;
};
export type CustomShadow = { sun: "morning" | "noon" | "afternoon"; ask?: "shadow" | "sun"; name?: string };
const SUN_WORDS = { morning: ["Buổi sáng", "phía Đông"], noon: ["Buổi trưa", "trên đỉnh đầu"], afternoon: ["Buổi chiều", "phía Tây"] } as const;
export const shadowPrompt = (s: CustomShadow, name: string) =>
  s.ask === "sun"
    ? `Nhìn bóng của ${name}: Mặt Trời đang ở đâu? Chạm vào chỗ đó nhé!`
    : `${SUN_WORDS[s.sun][0]}, Mặt Trời ở ${SUN_WORDS[s.sun][1]}. Bóng của ${name} nằm ở đâu? Chạm vào chỗ đó nhé!`;
export const shadowOk = (s: CustomShadow | undefined) => !!s && s.sun in SUN_WORDS && (s.ask === undefined || s.ask === "shadow" || s.ask === "sun");
export type CustomArea = { cols: number; rows: number; area: number; perimeter?: number };
export const AREA_DEFAULT_GRID = { cols: 8, rows: 5 } as const;
export const areaOk = (a: CustomArea | undefined) => !!a && AreaGridPayloadSchema.safeParse(a).success;
export const areaPrompt = (a: CustomArea) =>
  `Tô một hình chữ nhật có diện tích ${a.area} ô vuông${a.perimeter !== undefined ? ` và chu vi ${a.perimeter} cạnh ô` : ""} nhé! Chạm vào ô để tô, xong thì bấm Xong.`;
export type CustomGraph = { rows: { name: string; count: number; image?: string }[] };
export const GRAPH_PROMPT = "Đếm từng loại rồi tô biểu đồ tranh nhé! Chạm vào ô để tô, xong thì bấm Xong.";
export const GRAPH_ROWS_MAX = 4;
/** Hình cho hàng chưa có hình (mỗi hàng một hình khác nhau). */
const GRAPH_FALLBACK = ["shape-circle", "shape-square", "shape-triangle", "shape-star"];
const GRAPH_NAME_MAX = 20;
export const graphOk = (g: CustomGraph | undefined) => {
  if (!g || g.rows.length < 2 || g.rows.length > GRAPH_ROWS_MAX) return false;
  const names = g.rows.map((r) => r.name.trim().toLocaleLowerCase("vi"));
  return (
    names.every((n) => n.length > 0 && n.length <= GRAPH_NAME_MAX) &&
    new Set(names).size === names.length &&
    g.rows.every((r) => Number.isInteger(r.count) && r.count >= 0 && r.count <= GRAPH_MAX) &&
    g.rows.some((r) => r.count > 0)
  );
};
/** Hình của từng hàng: hình đã chọn, hoặc hình khối chưa dùng (hai hàng trùng hình thì hàng sau đổi sang hình khối). */
export function graphAssets(g: CustomGraph): string[] {
  const used = new Set<string>();
  const spare = GRAPH_FALLBACK.filter((k) => !g.rows.some((r) => r.image === k));
  return g.rows.map((r) => {
    const asset = r.image && !used.has(r.image) ? r.image : spare.shift()!;
    used.add(asset);
    return asset;
  });
}
export type CustomTone = { word: string };
export const TONE_PROMPT = "Chọn dấu thanh cho đúng rồi bấm Xong nhé!";
export const toneOk = (t: CustomTone | undefined) => !!t && ToneMarkPayloadSchema.safeParse({ word: t.word.trim() }).success;
const TONE_NAME: Record<Tone, string> = { none: "không có dấu (thanh ngang)", sac: "dấu sắc", huyen: "dấu huyền", hoi: "dấu hỏi", nga: "dấu ngã", nang: "dấu nặng" };
export type CustomPlace = { name: string; place: PlaceId; where: Spot };
export const PLACE_PROMPT = "Nghe rồi đặt đồ vật vào đúng chỗ nhé!";
/** Hình khi câu đặt đồ vật chưa có hình. */
export const PLACE_FALLBACK_ASSET = "teddy";
const PLACE_NAME_MAX = 30;
export const placeOk = (p: CustomPlace | undefined) =>
  !!p && p.name.trim().length > 0 && p.name.trim().length <= PLACE_NAME_MAX && p.place in PLACES && (PLACES[p.place].spots as readonly string[]).includes(p.where);
export const LAB_KINDS = ["float", "magnet", "melt", "light", "circuit", "absorb"] as const;
export type CustomLab = { lab: (typeof LAB_KINDS)[number]; name: string; yes: boolean; heat?: "sun" | "fire" };
const LAB_NAME_MAX = 40;
export const labOk = (l: CustomLab | undefined) => !!l && (LAB_KINDS as readonly string[]).includes(l.lab) && l.name.trim().length > 0 && l.name.trim().length <= LAB_NAME_MAX;
export function labPrompt(l: CustomLab): string {
  const name = l.name.trim();
  if (l.lab === "float") return `Thả ${name} vào chậu nước: nổi hay chìm? Em đoán rồi chạm nút nhé!`;
  if (l.lab === "magnet") return `Đưa nam châm lại gần ${name}: có bị hút không? Em đoán rồi chạm nút nhé!`;
  if (l.lab === "light") return `Chiếu đèn pin vào ${name}: ánh sáng có đi qua không? Em đoán rồi chạm nút nhé!`;
  if (l.lab === "circuit") return `Đặt ${name} vào chỗ hở của mạch điện: đèn có sáng không? Em đoán rồi chạm nút nhé!`;
  if (l.lab === "absorb") return `Nhỏ nước lên ${name}: có thấm nước không? Em đoán rồi chạm nút nhé!`;
  return `Để ${name} ${l.heat === "fire" ? "gần lửa" : "dưới nắng hè thật lâu"}, nó có tan chảy không? Em đoán rồi chạm nút nhé!`;
}
/** Hình khi câu thí nghiệm chưa có hình. */
export const LAB_FALLBACK_ASSET = "magnifier";
export type CustomBody = { parts: string[] };
export const BODY_PROMPT = "Bạn nhỏ gọi tên bộ phận nào, em chạm vào chỗ đó trên hình nhé!";
export const BODY_MAX = 4;
export const bodyOk = (b: CustomBody | undefined) => !!b && BodyMapPayloadSchema.safeParse({ asks: b.parts }).success;
export type CustomChart = { from: number; rows: number; find?: number; skip?: { start: number; step: number } };
/** Ô trống của câu "tìm số": chính số đó và các ô ngay trên, dưới, bên cạnh (cùng hàng) có trong bảng. */
export function chartBlanks(c: { from: number; rows: number }, target: number): number[] {
  const end = c.from + c.rows * 10 - 1;
  const row = (n: number) => Math.floor((n - 1) / 10);
  return [target, target - 10, target + 10, target - 1, target + 1].filter((n) => n >= c.from && n <= end && (Math.abs(n - target) !== 1 || row(n) === row(target)));
}
function chartPayload(c: CustomChart) {
  return c.find !== undefined ? { from: c.from, rows: c.rows, find: { target: c.find, blanks: chartBlanks(c, c.find) } } : { from: c.from, rows: c.rows, skip: c.skip ? { ...c.skip } : undefined };
}
/** Bắt đầu đếm thêm khi không ghi: bội đầu tiên của bước đếm có trong bảng (bảng 41–70, đếm thêm 5 → 45). */
export const chartDefaultStart = (from: number, step: number) => Math.ceil(from / step) * step;
export const chartOk = (c: CustomChart | undefined) => !!c && HundredChartPayloadSchema.safeParse(chartPayload(c)).success;
export const chartPrompt = (c: CustomChart) =>
  c.find !== undefined ? `Số ${c.find} nằm ở ô trống nào? Chạm vào ô đó nhé!` : c.skip ? `Đếm thêm ${c.skip.step}: tô các số ${[0, 1, 2].map((k) => c.skip!.start + k * c.skip!.step).join(", ")}… trên bảng, rồi bấm Xong.` : "";
export type CustomPath = { rows: string[]; start: [number, number]; goal: [number, number]; goalAsset?: string };
export const PATH_PROMPT = "Đưa bạn nhỏ tới trường: chạm vào ô bên cạnh để đi từng bước, chỉ đi trên vỉa hè và vạch kẻ đường nhé!";
export const PATH_MAX = 7;
export function pathOk(p: CustomPath | undefined): boolean {
  if (!p || p.rows.length < 2 || p.rows.length > PATH_MAX) return false;
  const w = p.rows[0]!.length;
  if (w < 2 || w > PATH_MAX || !p.rows.every((r) => r.length === w && PATH_CHARS.test(r))) return false;
  if (![p.start, p.goal].every(([r, c]) => SAFE_CELLS.has(p.rows[r]?.[c] ?? ""))) return false;
  return p.start.join() !== p.goal.join() && nextSafeStep(p.rows, p.start, p.goal) !== null;
}
export type CustomBuild = { picture: string; spares: number };
export const buildPrompt = (picture: string) => `Ghép các hình thành ${picture} nhé! Chạm một hình, rồi chạm vào chỗ của nó.`;
export const buildOk = (b: CustomBuild | undefined) => !!b && !!shapePicture(b.picture) && Number.isInteger(b.spares) && b.spares >= 0 && b.spares <= 3;
export type CustomBalance = { mass: number; unit: "kg" | "g"; weights: number[] };
/** Vật mặc định trên đĩa cân khi câu không chọn hình. */
export const BALANCE_THING = "backpack";
export const balancePrompt = (mass: number, unit: string) => `Vật nặng ${mass} ${unit}. Đặt quả cân lên đĩa bên phải cho cân thăng bằng, rồi bấm "Thả cân".`;
export const balanceOk = (b: CustomBalance | undefined) =>
  !!b &&
  Number.isInteger(b.mass) && b.mass >= 1 && b.mass <= 5000 &&
  b.weights.length >= 2 && b.weights.length <= 8 &&
  b.weights.every((w) => Number.isInteger(w) && w >= 1 && w <= 2000) &&
  balanceSet(b.weights, b.mass) !== null;
export type CustomPick = { right: string[]; wrong: string[] };
export const PICK_PROMPT = "Chạm vào TẤT CẢ thẻ đúng, rồi bấm Xong.";
export const PICK_MAX = 8;
export const pickOk = (p: CustomPick | undefined) => {
  if (!p || p.right.length < 2 || p.wrong.length < 1 || p.right.length + p.wrong.length > PICK_MAX) return false;
  const all = [...p.right, ...p.wrong];
  return all.every((x) => x.trim() && x.length <= ANSWER_MAX) && new Set(all.map((x) => x.trim().toLocaleLowerCase("vi"))).size === all.length;
};
export type CustomSpell = { letters: string[]; distractors: string[] };
export const SPELL_PROMPT = "Chạm các chữ theo thứ tự để ghép thành từ nhé!";
export const spellOk = (sp: CustomSpell | undefined) =>
  !!sp &&
  sp.letters.length >= 2 &&
  sp.letters.length <= 8 &&
  [...sp.letters, ...sp.distractors].every((x) => x.trim() === x && x.length >= 1 && x.length <= 3) &&
  sp.distractors.length <= 4 &&
  new Set(sp.distractors).size === sp.distractors.length &&
  !sp.distractors.some((d) => sp.letters.includes(d));
/** "m-è-o" hoặc "m è o" → ["m", "è", "o"]; "é, e" → ["é", "e"]. */
export const splitSpell = (text: string) => text.split(/[\s,\-–]+/u).map((x) => x.trim()).filter(Boolean);
export type CustomLine = { min: number; max: number; step: number; target: number };
export const lineOk = (l: CustomLine | undefined) => { const s = l && lineScaleOf(l); return !!s && lineTargets(s).includes(l!.target); };
export const tracePrompt = (letter: string) => `Tô ${/\d/.test(letter) ? "số" : "chữ"} ${letter} nhé! Bắt đầu ở chấm xanh số 1.`;
export const traceOk = (t: CustomTrace | undefined) => !!t && Object.hasOwn(LETTER_STROKES, t.letter);
export const COUNT_MAX = 10;
export const COUNT_PROMPT = "Có tất cả bao nhiêu? Chạm vào từng hình để đếm nhé!";
export const countOk = (c: CustomCount | undefined) =>
  !!c && c.counts.length >= 1 && c.counts.length <= 3 && c.counts.every((n) => Number.isInteger(n) && n >= 1) && c.counts.reduce((a, b) => a + b, 0) <= COUNT_MAX;
/** Ví hợp với giá (tối đa 6 loại, luôn trả đúng được): tiền lẻ tới 10.000 cho giá nhỏ, thêm 20.000/50.000, rồi 100.000 cho giá trên 100.000; có tờ 500 nếu giá lẻ 500. */
export function walletFor(price: number): number[] {
  const notes = price <= 10000 ? [1000, 2000, 5000, 10000] : price <= 100000 ? [1000, 2000, 5000, 10000, 20000, 50000] : [1000, 2000, 5000, 10000, 50000, 100000];
  // Giá lẻ 500: thêm tờ 500, bỏ tờ 2.000 cho ví vẫn tối đa 6 loại (1.000 + 500 vẫn trả được mọi số lẻ).
  return price % 1000 === 500 ? [500, ...(notes.length >= 6 ? notes.filter((v) => v !== 2000) : notes)] : notes;
}
export const moneyOk = (m: CustomMoney | undefined) =>
  !!m && m.notes.length >= 2 && m.notes.length <= 6 && m.notes.every((v) => (VN_NOTES as readonly number[]).includes(v)) && payWith(m.price, m.notes) !== null;
/** Đồng hồ: giờ đúng / giờ rưỡi thì có thể chỉ đặt kim ngắn; phút lẻ thì bé phải đặt cả hai kim. */
export const clockBoth = (c: CustomClock) => c.both === true || c.minute % 30 !== 0;

export const CUSTOM_MIN = 6;
export const CUSTOM_REGION_ID = "bo-cau-hoi";
export const DEFAULT_SET_NAME = "Bộ câu hỏi của bố mẹ";
export const TRUE = "Đúng";
export const FALSE = "Sai";
export const PROMPT_MAX = 160;
export const ANSWER_MAX = 60;
export const PASSAGE_MAX = 500;
/** Dạng câu hiện được đoạn văn đọc hiểu. */
export const KIND_HAS_PASSAGE: Record<CustomKind, boolean> = { choice: true, truefalse: true, number: false, order: true, pairs: true, groups: true, ruler: false, thermo: false, pattern: false, clock: false, money: false, count: false, trace: false, line: false, spell: false, fraction: false, pick: true, balance: false, build: false, path: false, chart: false, body: false, lab: false, place: false, tone: false, graph: false, area: false, shadow: false, map: false, calendar: false, share: false, size: false, spot: false, code: false, words: false, frame: false, copy: false, punct: false, clap: false, paint: false };
export const MAX_GROUPS = 3;
export const PATTERN_MIN = 4;
export const PATTERN_MAX = 10;
export const PATTERN_PROMPT = "Cái gì còn thiếu ở ô có dấu hỏi?";
export const MAX_GROUP_CARDS = 8;

/** Id câu tự soạn từ id câu chơi (`custom:<dải>:<id>`); null nếu không phải câu tự soạn. */
export function customQuestionId(itemId: string): string | null {
  const m = /^custom:[a-z]+:(.+)$/.exec(itemId);
  return m ? m[1]! : null;
}

export type CustomSet = { id: string; name: string; regionId: string; skillId: string; questions: CustomQuestion[] };

export const setRegionId = (setId: string) => (setId ? `bo-de-${setId}` : CUSTOM_REGION_ID);
const setSkillId = (setId: string) => (setId ? `custom.${setId}` : "custom.quiz");

const clean = (xs: string[]) => xs.map((a) => a.trim()).filter(Boolean);

/** Nhóm đã bỏ khoảng trắng thừa và thẻ trống; bỏ nhóm trống hẳn (chưa gõ gì). */
export function cleanGroups(q: Pick<CustomQuestion, "groups">): CustomGroup[] {
  return (q.groups ?? [])
    .map((g) => {
      // Giữ hình đi cùng thẻ của nó khi bỏ thẻ trống.
      const cards = g.items.map((text, i) => ({ text: text.trim(), image: g.images?.[i] ?? null })).filter((c) => c.text);
      const images = cards.map((c) => c.image);
      return { name: g.name.trim(), items: cards.map((c) => c.text), ...(images.some(Boolean) ? { images } : {}) };
    })
    .filter((g) => g.name || g.items.length);
}

function groupsOk(q: CustomQuestion): boolean {
  const groups = cleanGroups(q);
  const cards = groups.flatMap((g) => g.items);
  const distinct = (xs: string[]) => new Set(xs.map((x) => x.toLocaleLowerCase("vi"))).size === xs.length;
  return (
    groups.length >= 2 &&
    groups.length <= MAX_GROUPS &&
    groups.every((g) => g.name && g.items.length > 0) &&
    cards.length >= 2 &&
    cards.length <= MAX_GROUP_CARDS &&
    distinct(groups.map((g) => g.name)) &&
    distinct(cards)
  );
}
const NUMBER = /^\d{1,4}$/;

function rulerOk(ruler: CustomRuler | undefined): ruler is CustomRuler {
  if (!ruler || !rulerThing(ruler.asset)) return false;
  const { start, length } = ruler;
  return Number.isInteger(start) && Number.isInteger(length) && start >= 0 && length >= 1 && start + length <= RULER_MAX_CM;
}

function thermoOk(thermo: CustomThermo | undefined): thermo is CustomThermo {
  if (!thermo) return false;
  const scale = THERMO_SCALES.find((sc) => sameScale(sc, thermo));
  return !!scale && onScale(scale, thermo.value) && (thermo.context === undefined || !!thermoContext(thermo.context));
}

const sameText = (a: string, b: string) => a.trim().toLocaleLowerCase("vi") === b.trim().toLocaleLowerCase("vi");

function patternOk(q: CustomQuestion): boolean {
  const cells = q.answers;
  const gap = q.patternGap;
  return (
    cells.length >= PATTERN_MIN &&
    cells.length <= PATTERN_MAX &&
    cells.every((c) => c.trim()) &&
    gap !== undefined &&
    Number.isInteger(gap) &&
    gap >= 1 &&
    gap < cells.length &&
    cells.some((c) => !sameText(c, cells[0]!))
  );
}

/** Nhóm lặp ngắn nhất (lặp ít nhất 2 lần) của một dãy, hoặc undefined nếu dãy không lặp. */
export function repeatUnit(cells: readonly string[]): number | undefined {
  for (let u = 1; u * 2 <= cells.length; u++) if (cells.every((c, i) => sameText(c, cells[i % u]!))) return u;
  return undefined;
}

/** Câu có chơi được không; trả về tên dạng câu bị lỗi, hoặc null nếu hợp lệ. */
export function questionProblem(q: CustomQuestion): CustomKind | "prompt" | null {
  const kind = q.kind ?? "choice";
  if (!q.prompt.trim()) return "prompt";
  const answers = clean(q.answers);
  switch (kind) {
    case "choice":
      return answers.length >= 2 ? null : kind;
    case "truefalse":
      return answers[0] === TRUE || answers[0] === FALSE ? null : kind;
    case "number":
      return answers.length === 1 && NUMBER.test(answers[0]) ? null : kind;
    case "order":
      return answers.length >= 2 && answers.length <= 6 ? null : kind;
    case "pairs": {
      const pairs = (q.pairs ?? []).filter((p) => p.left.trim() || p.right.trim());
      return pairs.length >= 2 && pairs.length <= 6 && pairs.every((p) => p.left.trim() && p.right.trim()) ? null : kind;
    }
    case "groups":
      return groupsOk(q) ? null : kind;
    case "ruler":
      return rulerOk(q.ruler) ? null : kind;
    case "thermo":
      return thermoOk(q.thermo) ? null : kind;
    case "clock":
      return clockOk(q.clock) ? null : kind;
    case "money":
      return moneyOk(q.money) ? null : kind;
    case "count":
      return countOk(q.count) ? null : kind;
    case "trace":
      return traceOk(q.trace) ? null : kind;
    case "line":
      return lineOk(q.line) ? null : kind;
    case "spell":
      return spellOk(q.spell) ? null : kind;
    case "fraction":
      return fractionOk(q.fraction) ? null : kind;
    case "pick":
      return pickOk(q.pick) ? null : kind;
    case "balance":
      return balanceOk(q.balance) ? null : kind;
    case "build":
      return buildOk(q.build) ? null : kind;
    case "path":
      return pathOk(q.path) ? null : kind;
    case "chart":
      return chartOk(q.chart) ? null : kind;
    case "body":
      return bodyOk(q.body) ? null : kind;
    case "lab":
      return labOk(q.lab) ? null : kind;
    case "place":
      return placeOk(q.place) ? null : kind;
    case "tone":
      return toneOk(q.tone) ? null : kind;
    case "graph":
      return graphOk(q.graph) ? null : kind;
    case "area":
      return areaOk(q.area) ? null : kind;
    case "shadow":
      return shadowOk(q.shadow) ? null : kind;
    case "map":
      return mapOk(q.map) ? null : kind;
    case "calendar":
      return calendarOk(q.calendar) ? null : kind;
    case "share":
      return shareOk(q.share) ? null : kind;
    case "size":
      return sizeOk(q.size) ? null : kind;
    case "spot":
      return spotOk(q.spot) ? null : kind;
    case "code":
      return codeOk(q.code) ? null : kind;
    case "words":
      return wordsOk(q.words, q.lang) ? null : kind;
    case "frame":
      return frameOk(q.frame) ? null : kind;
    case "copy":
      return copyOk(q.copy) ? null : kind;
    case "punct":
      return punctOk(q.punct) ? null : kind;
    case "clap":
      return clapOk(q.clap) ? null : kind;
    case "paint":
      return paintOk(q.paint) ? null : kind;
    case "pattern":
      return patternOk(q) ? null : kind;
  }
}

/** Câu sắp xếp, ghép cặp, xếp nhóm, chọn hết mang đoạn truyện ở cấp câu (hiện trên trò chơi); trắc nghiệm đặt trong payload. */
function toItem(q: CustomQuestion, tier: Tier, skillId: string): Item | null {
  const item = toItemCore(q, tier, skillId);
  const passage = q.passage?.trim().slice(0, PASSAGE_MAX);
  if (!item || !passage || !KIND_HAS_PASSAGE[q.kind ?? "choice"] || item.minigame === "multiple-choice") return item;
  return { ...item, passage, passageLang: q.lang ?? "vi-VN" };
}

function toItemCore(q: CustomQuestion, tier: Tier, skillId: string): Item | null {
  if (questionProblem(q) !== null) return null;
  const answers = clean(q.answers);
  const prompt = q.prompt.trim();
  const lang: SpeechLang = q.lang ?? "vi-VN";
  const base = { id: `custom:${tier}:${q.id}`, skillId, tier, difficulty: 1 as const, prompt, promptLang: lang };
  /** Câu tiếng Anh: kiểu chơi hiện chữ trên màn bằng tiếng Anh. */
  const en = q.lang === "en-US" ? { lang: "en-US" as const } : {};
  const passageText = q.passage?.trim().slice(0, PASSAGE_MAX);
  const visuals = { ...(q.image ? { visuals: [{ asset: q.image, count: 1 }] } : {}), ...(passageText ? { passage: passageText, passageLang: lang } : {}) };
  switch (q.kind ?? "choice") {
    case "choice": {
      const images = q.answers.map((a, i) => ({ text: a.trim(), image: q.answerImages?.[i] ?? null })).filter((x) => x.text);
      const choices = shuffle(
        mulberry32(hashString(q.id)),
        images.slice(0, 6).map(({ text, image }, i) =>
          image ? (q.pictureOnly ? { id: `a${i}`, asset: image } : { id: `a${i}`, asset: image, text }) : { id: `a${i}`, text },
        ),
      );
      return {
        ...base,
        minigame: "multiple-choice",
        hints: [passageText ? "Đọc lại đoạn văn thật chậm nhé!" : "Đọc kỹ câu hỏi nhé!", "Loại bớt những đáp án chắc chắn sai.", `Đáp án đúng: ${answers[0]}`],
        payload: { ...visuals, choices, answerId: "a0" },
      };
    }
    case "truefalse":
      return {
        ...base,
        minigame: "multiple-choice",
        hints: ["Đọc kỹ câu nhé!", "Câu này nói đúng hay nói sai nhỉ?", `Đáp án: ${answers[0]}`],
        payload: { ...visuals, choices: [{ id: "t", text: TRUE }, { id: "f", text: FALSE }], answerId: answers[0] === TRUE ? "t" : "f" },
      };
    case "number":
      return {
        ...base,
        minigame: "number-input",
        hints: ["Đọc kỹ câu hỏi nhé!", "Dùng ngón tay hoặc giấy nháp để tính.", `Đáp án: ${answers[0]}`],
        payload: { ...(q.image ? { visuals: [{ asset: q.image, count: 1 }] } : {}), answer: Number(answers[0]) },
      };
    case "order":
      return {
        ...base,
        minigame: "order-sequence",
        hints: ["Cái gì đến trước nhỉ?", `Đầu tiên là: ${answers[0]}`, `Thứ tự đúng: ${answers.join(" → ")}`],
        payload: { tokens: answers, lang },
      };
    case "pairs": {
      const pairs = (q.pairs ?? []).filter((p) => p.left.trim() || p.right.trim()).map((p) => ({ ...p, left: p.left.trim(), right: p.right.trim() }));
      const card = (text: string, asset?: string) => (asset ? { text, asset } : { text });
      return {
        ...base,
        minigame: "drag-match",
        hints: ["Ghép từng cặp hợp với nhau nhé.", `Ví dụ: ${pairs[0].left} — ${pairs[0].right}`, pairs.map((p) => `${p.left} — ${p.right}`).join(", ")],
        payload: { pairs: pairs.map((p) => ({ left: card(p.left, p.leftImage), right: card(p.right, p.rightImage) })) },
      };
    }
    case "groups": {
      const groups = cleanGroups(q);
      const first = groups[0];
      return {
        ...base,
        minigame: "sort-bins",
        hints: ["Chạm một thẻ, rồi chạm vào nhóm của nó.", `“${first.items[0]}” thuộc nhóm “${first.name}”.`, groups.map((g) => `${g.name}: ${g.items.join(", ")}`).join(" — ")],
        payload: {
          bins: groups.map((g, i) => ({ id: `g${i}`, label: g.name })),
          items: groups.flatMap((g, i) => g.items.map((text, j) => ({ card: g.images?.[j] ? { text, asset: g.images[j]! } : { text }, bin: `g${i}` }))),
        },
      };
    }
    case "ruler": {
      const { asset, start, length } = q.ruler!;
      const wrong = rulerWrongValues(start, length).map((v, i) => ({ id: `w${i}`, text: String(v), errorTag: "length.ruler" }));
      const choices = shuffle(mulberry32(hashString(q.id)), [{ id: "a", text: String(length) }, ...wrong]);
      return {
        ...base,
        minigame: "ruler-read",
        hints: rulerHints(start, length),
        payload: { asset, label: rulerThing(asset)!.label, start, length, choices, answerId: "a" },
      };
    }
    case "pattern": {
      const cells = q.answers.map((text, i) => ({ text: text.trim(), image: q.patternImages?.[i] ?? null }));
      const gap = q.patternGap!;
      const card = (c: { text: string; image: string | null }) => (c.image ? { text: c.text, asset: c.image } : { text: c.text });
      const answer = cells[gap]!;
      const numeric = cells.every((c) => /^-?\d+$/.test(c.text));
      let wrong: { text: string; image: string | null }[];
      if (numeric) {
        const n = Number(answer.text);
        const step = Math.abs(Number(cells[1]!.text) - Number(cells[0]!.text)) || 1;
        wrong = [n + step, n - step, n + 2 * step, n + 1]
          .filter((v, i, all) => v >= 0 && v !== n && all.indexOf(v) === i)
          .slice(0, 2)
          .map((v) => ({ text: String(v), image: null }));
      } else {
        wrong = cells.filter((c, i) => !sameText(c.text, answer.text) && cells.findIndex((x) => sameText(x.text, c.text)) === i).slice(0, 3);
      }
      const tag = numeric ? "pattern.number" : "pattern.repeat";
      const choices = shuffle(mulberry32(hashString(q.id)), [{ id: "a", ...card(answer) }, ...wrong.map((c, i) => ({ id: `w${i}`, ...card(c), errorTag: tag }))]);
      const unit = numeric ? undefined : repeatUnit(cells.map((c) => c.text));
      return {
        ...base,
        minigame: "pattern-next",
        hints: [
          numeric ? "Xem từ một số sang số kế tiếp thì tăng hay giảm, bao nhiêu." : "Nhìn xem nhóm nào cứ lặp đi lặp lại.",
          unit ? `Nhóm lặp lại là: ${cells.slice(0, unit).map((c) => c.text).join(" – ")}.` : `Ô đứng trước ô trống là: ${cells[gap - 1]!.text}.`,
          `Ô còn thiếu là: ${answer.text}.`,
        ],
        payload: { cells: cells.map((c, i) => (i === gap ? null : card(c))), ...(unit ? { unit } : {}), choices, answerId: "a" },
      };
    }
    case "clock": {
      const { hour, minute } = q.clock!;
      const both = clockBoth(q.clock!);
      return { ...base, minigame: "clock-set", hints: clockHints({ hour, minute }, both), payload: { hour, minute, move: both ? "both" : "hour", ...en } };
    }
    case "lab": {
      const l = q.lab!;
      const name = l.name.trim();
      const object = { asset: q.image ?? LAB_FALLBACK_ASSET, name: `${name[0]!.toLocaleUpperCase("vi")}${name.slice(1)}` };
      if (l.lab === "float")
        return { ...base, minigame: "float-sink-lab", hints: ["Vật nhẹ, rỗng, làm bằng gỗ hay nhựa thường nổi.", "Vật đặc, làm bằng sắt hay đá thường chìm.", `${object.name} ${l.yes ? "nổi" : "chìm"}.`], payload: { object, floats: l.yes } };
      if (l.lab === "magnet")
        return { ...base, minigame: "magnet-lab", hints: ["Nam châm chỉ hút đồ làm bằng sắt.", "Gỗ, nhựa, giấy, vàng, nhôm không bị hút.", `${object.name} ${l.yes ? "bị hút" : "không bị hút"}.`], payload: { object, magnetic: l.yes } };
      if (l.lab === "light")
        return { ...base, minigame: "light-lab", hints: ["Kính, nước trong, ni lông trong cho ánh sáng đi qua.", "Gỗ, giấy dày, sắt, đá chắn ánh sáng và tạo bóng.", `${object.name} ${l.yes ? "cho ánh sáng đi qua" : "chắn ánh sáng"}.`], payload: { object, transparent: l.yes } };
      if (l.lab === "circuit")
        return { ...base, minigame: "circuit-lab", hints: ["Kim loại (sắt, đồng, nhôm) dẫn điện.", "Nhựa, gỗ, cao su, giấy, thủy tinh không dẫn điện.", `${object.name} ${l.yes ? "dẫn điện — đèn sáng" : "không dẫn điện — đèn tắt"}.`], payload: { object, conducts: l.yes } };
      if (l.lab === "absorb")
        return { ...base, minigame: "absorb-lab", hints: ["Vải bông, giấy, bọt biển, bánh mì có nhiều lỗ nhỏ nên hút nước.", "Nhựa, kim loại, cao su, thủy tinh không thấm nước: nước đọng thành giọt.", `${object.name} ${l.yes ? "thấm nước" : "không thấm nước"}.`], payload: { object, absorbs: l.yes } };
      return { ...base, minigame: "melt-lab", hints: ["Nước đá, kem, bơ, sô-cô-la, sáp dễ tan khi gặp nóng.", "Đá, sắt, gỗ, vải không tan vì chút nóng như vậy.", `${object.name} ${l.yes ? "tan chảy" : "vẫn cứng"}.`], payload: { object, melts: l.yes, ...(l.heat === "fire" ? { heat: "fire" as const } : {}) } };
    }
    case "paint": {
      const things = q.paint!.things;
      const en = q.lang === "en-US";
      const named = things.filter((x) => x.color);
      return {
        ...base,
        promptLang: lang,
        minigame: "paint-it",
        hints: en
          ? ["Choose a colour first, then tap the thing.", "Tap a thing again with the same colour to wash it off.", named.map((x) => `${x.name.trim()}: ${x.color}`).join("; ") + "."]
          : ["Chọn màu trước rồi chạm vào đồ vật.", "Chạm lại đồ vật bằng đúng màu đó thì màu được xóa đi.", named.map((x) => `${x.name.trim()}: màu ${PAINT_VI[x.color!]}`).join("; ") + "."],
        payload: {
          objects: things.map((x, i) => {
            const shape = PAINT_SHAPE_NAMES[x.name.trim().toLocaleLowerCase("vi")];
            return x.image ? { asset: x.image, name: x.name.trim() } : shape ? { shape, name: x.name.trim() } : { asset: PAINT_FALLBACK[i]!, name: x.name.trim() };
          }),
          palette: paintPalette(q.paint!),
          targets: things.map((x) => x.color),
          ...(en ? { lang: "en-US" as const } : {}),
        },
      };
    }
    case "clap": {
      const parts = clapParts(q.clap!.text);
      const en = q.lang === "en-US";
      const word = parts.join(en ? "" : " ");
      return {
        ...base,
        promptLang: lang,
        minigame: "clap-syllables",
        hints: ["Nói thật chậm, mỗi lần mở miệng là một tiếng.", `Đặt tay dưới cằm, nói “${word}”: cằm hạ xuống mấy lần?`, `“${word}” có ${parts.length} tiếng: ${parts.join(" — ")}. Vỗ ${parts.length} cái rồi bấm Xong.`],
        payload: { parts, ...(q.image ? { asset: q.image } : {}), ...(en ? { lang: "en-US" as const } : {}) },
      };
    }
    case "punct": {
      const en = q.lang === "en-US";
      return {
        ...base,
        promptLang: lang,
        minigame: "punctuate",
        hints: en
          ? ["Read the sentence aloud: where do you stop?", "A question ends with a question mark; a list has commas between the things.", `The sentence is: ${q.punct!.text}`]
          : ["Đọc to cả câu: chỗ nào ngắt hơi, chỗ nào hết ý?", "Câu hỏi thì có dấu chấm hỏi; kể nhiều thứ liền nhau thì có dấu phẩy; câu reo lên thì có dấu chấm than.", `Câu đúng là: ${q.punct!.text}`],
        payload: { ...punctPayload(q.punct!)!, ...(en ? { lang: "en-US" as const } : {}) },
      };
    }
    case "copy": {
      const c = q.copy!;
      return {
        ...base,
        promptLang: lang,
        minigame: "grid-copy",
        hints: c.mirror
          ? ["Đường đỏ là trục đối xứng: gấp đôi theo đường đỏ thì hai nửa chồng khít lên nhau.", "Ô sát trục bên trái thì tô ô sát trục bên phải; ô cách trục 2 ô thì bên phải cũng cách 2 ô.", "Làm từng hàng: đếm xem mỗi ô màu cách đường đỏ mấy ô rồi tô bên phải cho đúng."]
          : ["Nhìn hình mẫu: ô màu nằm ở hàng nào, cột nào?", "Làm từng hàng một: hàng trên cùng của mẫu có mấy ô màu, ở đâu?", "Đếm từ góc trên bên trái: xuống mấy hàng, sang mấy cột thì tới ô màu. Tô đủ rồi bấm Xong."],
        payload: { cols: c.cols, rows: c.rows, cells: c.cells.map(([r, k]) => [r, k] as [number, number]), ...(c.mirror ? { mirror: true as const } : {}), ...en },
      };
    }
    case "frame": {
      const f = q.frame!;
      const b = f.target - f.given;
      return {
        ...base,
        promptLang: lang,
        minigame: "ten-frame",
        hints: f.take
          ? ["Chạm vào một chấm là gạch nó đi.", `Gạch từng chấm và đếm tới ${f.given - f.target} thì dừng.`, `${f.given} − ${f.given - f.target} = ${f.target}. Gạch ${f.given - f.target} chấm rồi bấm Xong.`]
          : f.given === 0
            ? ["Mỗi ô chỉ đặt một thôi.", `Vừa chạm vừa đếm to: một, hai, ba… tới ${f.target} thì dừng.`, f.target > 5 ? `Đầy hàng trên là 5, rồi thêm ${f.target - 5} nữa.` : `Đặt ${f.target} ô rồi bấm Xong.`]
            : f.target > 10 && f.given < 10
              ? ["Lấp đầy khung đầu trước: khung đầy là 10.", `${f.given} thêm ${10 - f.given} là 10, còn ${b - (10 - f.given)} chấm đặt sang khung sau.`, `${f.given} + ${b} = ${f.target}. Thêm ${b} chấm rồi bấm Xong.`]
              : [`Khung có sẵn ${f.given} chấm — đếm tiếp từ ${f.given}.`, f.target === 10 ? "Khung đầy là 10: đếm xem còn mấy ô trống." : `Đếm tiếp: ${f.given + 1}, ${f.given + 2}…`, `${f.given} + ${b} = ${f.target}. Thêm ${b} chấm rồi bấm Xong.`],
        payload: { frames: Math.max(f.target, f.given) > 10 ? 2 : 1, given: f.given, target: f.target, ...(f.take ? { take: true as const } : {}), ...(q.image ? { asset: q.image } : {}), ...en },
      };
    }
    case "words": {
      const ws = wordsGrid(q.words!, q.lang)!;
      const en = q.lang === "en-US";
      return {
        ...base,
        minigame: "word-search",
        hints: en
          ? ["Look along each row, then down each column.", "Find the first letter of a word, then check the letters after it.", "Tap the shining letter, then the last letter of that word!"]
          : ["Dò từng hàng ngang, rồi từng cột dọc.", "Tìm chữ cái đầu của từ, rồi xem các chữ tiếp theo có đúng không — để ý dấu thanh!", "Chạm chữ đang sáng, rồi chạm chữ cuối của từ đó nhé!"],
        payload: { grid: ws.grid, words: ws.words, ...(en ? { lang: "en-US" as const } : {}) },
      };
    }
    case "code": {
      const steps = codeSteps(q.code!)!;
      return {
        ...base,
        minigame: "code-path",
        hints: ["Đặt ngón tay lên thỏ, đi thử từng ô tới cà rốt rồi mới xếp mũi tên.", `Đường ngắn nhất cần ${steps} bước. Mỗi mũi tên là đi 1 ô.`, "Chạm vào nút đang sáng nhé!"],
        payload: codePayload(q.code!),
      };
    }
    case "spot": {
      const s = q.spot!;
      return {
        ...base,
        promptLang: lang,
        minigame: "spot-difference",
        hints: ["So từng ô của hai tranh, từ trên xuống dưới.", "Có ô đổi hình, có ô mất hình hoặc thêm hình.", "Chạm vào ô đang sáng nhé!"],
        payload: { cols: s.cols, rows: s.rows, ...spotPictures(mulberry32(s.seed), s.cols, s.rows, s.diffs, SPOT_THEMES[s.theme]), ...(SPOT_GLYPH_THEMES.includes(s.theme) ? { glyphs: true as const } : {}), ...en },
      };
    }
    case "size": {
      const s = q.size!;
      return {
        ...base,
        promptLang: lang,
        minigame: "size-order",
        hints: [
          s.tower ? "Tháp nào ít khối nhất thì thấp nhất." : "Nhìn kỹ: cái nào bé xíu, cái nào to nhất?",
          s.order === "small-first" ? (s.tower ? "Tìm tháp thấp nhất trước." : "Tìm cái nhỏ nhất trước.") : s.tower ? "Tìm tháp cao nhất trước." : "Tìm cái to nhất trước.",
          "Chạm vào cái đang sáng nhé!",
        ],
        payload: { asset: s.tower ? "brick" : (q.image ?? SIZE_FALLBACK.asset), name: sizeName(s), sizes: [...SIZE_SHUFFLES[s.count]!], order: s.order, ...(s.tower ? { style: "tower" as const } : {}), ...en },
      };
    }
    case "share": {
      const s = q.share!;
      const each = Math.floor(s.total / s.groups);
      const rest = s.total % s.groups;
      return {
        ...base,
        promptLang: lang,
        minigame: "share-equal",
        hints: [
          "Chia lần lượt: mỗi bạn một cái, rồi lại mỗi bạn một cái…",
          rest ? "Khi trong bát còn ít hơn số bạn thì dừng lại." : "Chia tới khi bát hết.",
          `${s.total} : ${s.groups} = ${each}${rest ? ` (dư ${rest})` : ""} — mỗi bạn ${each} ${shareName(s)}.`,
        ],
        payload: { thing: { asset: q.image ?? SHARE_FALLBACK.asset, name: shareName(s) }, total: s.total, groups: s.groups, ...(rest ? { remainder: true } : {}), ...en },
      };
    }
    case "calendar": {
      const c = q.calendar!;
      const last =
        c.ask.kind === "weekday"
          ? `Ngày ${c.ask.day} là ${WEEKDAYS[weekdayOf(c.year, c.month, c.ask.day)]}.`
          : c.ask.kind === "shift"
            ? `Đó là ngày ${c.ask.from + c.ask.by}.`
            : `Đó là ngày ${findDay(c.year, c.month, c.ask.weekday, c.ask.last)}.`;
      return {
        ...base,
        promptLang: lang,
        minigame: "calendar-read",
        hints: [
          c.ask.kind === "find" ? `Tìm cột ${WEEKDAYS[c.ask.weekday]} ở hàng trên cùng.` : "Tìm ô ngày có viền xanh.",
          c.ask.kind === "weekday" ? "Dò thẳng lên hàng trên cùng để đọc thứ." : c.ask.kind === "shift" ? "Nhảy từng ô một — không đếm ô hôm nay." : "Dò cột đó xuống để tìm ô có số.",
          last,
        ],
        payload: { year: c.year, month: c.month, ask: structuredClone(c.ask), ...en },
      };
    }
    case "map": {
      const m = q.map!;
      const payload = mapPayload(m);
      let last: string;
      if (m.ask.kind === "dir") {
        const dir = directionOf(payload.places[m.ask.from]!.at, payload.places[m.ask.to]!.at)!;
        last = `${payload.places[m.ask.to]!.name} ở phía ${DIRS[dir].vi} của ${payload.places[m.ask.from]!.name}.`;
      } else {
        const end = walkTo(payload.places[m.ask.from]!.at, m.ask.steps, m.cols, m.rows)!;
        last = `Em đến hàng ${end[0] + 1}, cột ${end[1] + 1}.`;
      }
      return {
        ...base,
        promptLang: "vi-VN",
        minigame: "compass-map",
        hints: ["Trên bản đồ: Bắc ở trên, Nam ở dưới, Đông bên phải, Tây bên trái.", m.ask.kind === "dir" ? "Đặt ngón tay lên chỗ bắt đầu rồi nhìn về phía cần tìm." : "Đi từng chặng một: đếm từng ô bằng ngón tay.", last],
        payload,
      };
    }
    case "shadow": {
      const s = q.shadow!;
      return {
        ...base,
        promptLang: "vi-VN",
        minigame: "shadow-lab",
        hints: ["Bóng luôn nằm ở phía bên kia Mặt Trời.", "Mặt Trời thấp (sáng, chiều) thì bóng dài; Mặt Trời trên đỉnh đầu (trưa) thì bóng ngắn.", "Chạm vào chỗ đang sáng nhé!"],
        payload: { sun: s.sun, object: { asset: q.image ?? "tree", name: s.name?.trim() || (q.image ? "đồ vật" : "cái cây") }, ...(s.ask === "sun" ? { ask: "sun" as const } : {}) },
      };
    }
    case "area": {
      const a = q.area!;
      return {
        ...base,
        minigame: "area-grid",
        hints: [
          "Diện tích là số ô vuông bên trong hình.",
          a.perimeter !== undefined ? "Chu vi là số cạnh ô quanh mép hình: (dài + rộng) × 2." : `Tìm hai số nhân với nhau được ${a.area}: đó là chiều dài và chiều rộng.`,
          "Tô theo các ô đang sáng nhé!",
        ],
        payload: { cols: a.cols, rows: a.rows, area: a.area, ...(a.perimeter !== undefined ? { perimeter: a.perimeter } : {}) },
      };
    }
    case "graph": {
      const g = q.graph!;
      const assets = graphAssets(g);
      const rows = g.rows.map((r, i) => ({ asset: assets[i]!, name: r.name.trim(), count: r.count }));
      return {
        ...base,
        minigame: "picture-graph",
        hints: ["Đếm từng loại một. Chạm vào đồ vật đã đếm để đánh dấu.", "Mỗi đồ vật là một ô trong hàng của nó.", rows.map((r) => `${r.name}: ${r.count}`).join(" · ")],
        payload: { rows, ...en },
      };
    }
    case "tone": {
      const word = q.tone!.word.trim();
      return {
        ...base,
        promptLang: "vi-VN",
        minigame: "tone-mark",
        hints: ["Chạm từng dấu để nghe tiếng đổi thế nào.", "Đọc to tiếng đó: giọng đi lên, đi xuống, uốn hay gãy?", `“${word}” có ${TONE_NAME[toneOf(word)]}.`],
        payload: { word, ...(q.image ? { asset: q.image } : {}) },
      };
    }
    case "place": {
      // Đề đọc giọng Việt; câu "Đặt … ở …" trong trò chơi theo `lang`.
      const p = q.place!;
      return {
        ...base,
        promptLang: "vi-VN",
        minigame: "place-it",
        hints: ["Nghe lại câu: trên, dưới, trong hay bên cạnh?", "Trên là ở phía trên mặt, dưới là ở bên dưới, trong là ở bên trong.", "Chạm vào ô đang sáng nhé!"],
        payload: { thing: { asset: q.image ?? PLACE_FALLBACK_ASSET, name: p.name.trim() }, place: p.place, where: p.where, ...(lang === "en-US" ? { lang } : {}) },
      };
    }
    case "body":
      // Đề đọc giọng Việt; chỉ tên bộ phận theo `lang`.
      return {
        ...base,
        promptLang: "vi-VN",
        minigame: "body-map",
        hints: ["Nghe kỹ tên bộ phận, rồi chạm lên hình bạn nhỏ.", "Thử chạm lên chính người em trước.", "Chạm vào chỗ đang sáng nhé."],
        payload: { asks: [...q.body!.parts], ...(lang === "en-US" ? { lang } : {}) },
      };
    case "chart": {
      const c = q.chart!;
      const hints: [string, string, string] =
        c.find !== undefined
          ? ["Mỗi hàng có 10 số: sang phải một ô là thêm 1, xuống một hàng là thêm 10.", `Số ${c.find} ở hàng có các số từ ${Math.floor((c.find - 1) / 10) * 10 + 1} đến ${Math.floor((c.find - 1) / 10) * 10 + 10}.`, `Tìm số ${c.find - 1} rồi nhìn ô ngay sau nó.`]
          : [`Bắt đầu từ ${c.skip!.start}, mỗi lần đếm thêm ${c.skip!.step}.`, `Các số đầu tiên: ${[0, 1, 2].map((k) => c.skip!.start + k * c.skip!.step).join(", ")}.`, `Nhìn số vừa tô, đếm thêm ${c.skip!.step} ô nữa là tới số tiếp theo.`];
      return { ...base, minigame: "hundred-chart", hints, payload: chartPayload(c) };
    }
    case "path":
      return {
        ...base,
        minigame: "safe-path",
        hints: ["Chỉ đi trên ô xám (vỉa hè) và vạch kẻ trắng đen.", "Qua đường ở chỗ có vạch kẻ đường; tránh nước và công trường.", "Đi theo ô đang sáng nhé."],
        payload: { rows: [...q.path!.rows], start: [...q.path!.start], goal: [...q.path!.goal], ...(q.path!.goalAsset ? { goalAsset: q.path!.goalAsset } : {}) },
      };
    case "build": {
      const picture = shapePicture(q.build!.picture)!;
      const extras = sparesFor(picture.slots).slice(0, q.build!.spares);
      return {
        ...base,
        minigame: "shape-build",
        hints: ["Nhìn hình dạng của từng chỗ trống: tròn, vuông, tam giác hay chữ nhật?", `${picture.name[0]!.toUpperCase()}${picture.name.slice(1)} gồm ${shapeList(picture.slots)}.`, "Chọn hình đang sáng rồi đặt vào chỗ đang sáng nhé!"],
        payload: { name: picture.name, slots: picture.slots.map((s) => ({ ...s })), ...(extras.length ? { extras } : {}) },
      };
    }
    case "balance": {
      const { mass, unit, weights } = q.balance!;
      const set = (balanceSet(weights, mass) ?? []).map((i) => weights[i]!).sort((a, b) => b - a);
      return {
        ...base,
        minigame: "balance-scale",
        hints: ["Cộng khối lượng các quả cân trên đĩa sao cho bằng khối lượng của vật.", `Thử quả cân nặng nhất mà không quá ${mass} ${unit} trước.`, `Đặt ${set.map((w) => `${w} ${unit}`).join(" + ")} = ${mass} ${unit}.`],
        payload: { object: { asset: q.image ?? BALANCE_THING, mass }, unit, weights: [...weights] },
      };
    }
    case "pick": {
      const { right, wrong } = q.pick!;
      const cards = shuffle(mulberry32(hashString(q.id)), [...right.map((text) => ({ text, ok: true })), ...wrong.map((text) => ({ text, ok: false }))]).map((c, i) => ({ id: `c${i}`, ...c }));
      return {
        ...base,
        minigame: "pick-all",
        hints: ["Đọc từng thẻ, chọn mọi thẻ đúng — có thể có nhiều thẻ.", `Có ${right.length} thẻ đúng.`, `Chọn: ${right.join(", ")}.`],
        payload: { ...(q.image ? { scene: q.image } : {}), ...(q.lang === "en-US" ? { lang: "en-US" } : {}), cards },
      };
    }
    case "fraction": {
      const { parts, num, den, shape } = q.fraction!;
      return { ...base, minigame: "fraction-shade", hints: fractionHints(q.fraction!), payload: { parts, num, den, shape } };
    }
    case "spell": {
      const { letters, distractors } = q.spell!;
      return {
        ...base,
        minigame: "spell-word",
        hints: ["Đọc chậm từ đó, nghe từng âm một.", `Thẻ đầu tiên là “${letters[0]}”.`, `Ghép lần lượt: ${letters.join(" – ")}.`],
        payload: { letters, ...(distractors.length ? { distractors } : {}), ...(q.image ? { asset: q.image } : {}), say: letters.join(""), ...(q.lang === "en-US" ? { lang: "en-US" as const } : {}) },
      };
    }
    case "line": {
      const scale = lineScaleOf(q.line!)!;
      return { ...base, minigame: "number-line", hints: lineHints(scale, q.line!.target), payload: { ...scale, target: q.line!.target } };
    }
    case "trace": {
      const { letter } = q.trace!;
      return {
        ...base,
        minigame: "trace-letter",
        hints: ["Bắt đầu ở chấm xanh số 1 nhé.", "Tô theo nét mờ: xong nét số 1 rồi mới tới nét số 2.", "Nhìn chấm tím chạy, rồi tô theo nhé!"],
        payload: { letter, say: letter, ...(q.lang === "en-US" ? { lang: "en-US" as const } : {}) },
      };
    }
    case "count": {
      const { counts } = q.count!;
      const total = counts.reduce((a, b) => a + b, 0);
      const asset = q.image ?? "apple";
      const rng = mulberry32(hashString(q.id));
      const near = shuffle(rng, [total - 1, total + 1, total + 2, total - 2].filter((n) => n >= 1 && n <= 12 && n !== total));
      const group = counts.length > 1 ? counts.filter((n) => n !== total) : [];
      const choices = shuffle(rng, [total, ...[...new Set([...group.slice(0, 1), ...near])].slice(0, 2)]);
      const two = counts.length > 1;
      return {
        ...base,
        minigame: "tap-count",
        hints: [
          "Chạm vào từng hình, mỗi hình đếm một lần.",
          two ? "Đếm hết nhóm đầu rồi đếm tiếp sang nhóm sau — đừng đếm lại từ một." : "Đếm tới hình cuối cùng được bao nhiêu thì chọn số đó.",
          two ? `${counts.join(" thêm ")} là ${total}. Chạm vào số ${total} nhé!` : `Có ${total} hình. Chạm vào số ${total} nhé!`,
        ],
        payload: { groups: counts.map((count) => ({ asset, count })), choices, ...(q.lang === "en-US" ? { lang: "en-US" as const } : {}) },
      };
    }
    case "money": {
      const { price, notes } = q.money!;
      const plan = payWith(price, notes)!;
      return {
        ...base,
        minigame: "money-pay",
        hints: [
          "Chạm tờ tiền trong ví để đưa; chạm tờ đã đưa để lấy lại.",
          `Bắt đầu bằng tờ ${moneyText(plan[0]!)}, rồi thêm tờ nhỏ hơn.`,
          `Ví dụ: ${plan.map((v) => v.toLocaleString("de-DE")).join(" + ")} = ${price.toLocaleString("de-DE")}.`,
        ],
        payload: { price, notes: [...notes].sort((a, b) => a - b), ...(q.image ? { asset: q.image } : {}) },
      };
    }
    case "thermo": {
      const { min, max, step, value, context } = q.thermo!;
      const scale = { min, max, step: step as 1 | 2 | 5 };
      const wrong = thermoWrongValues(scale, value).map((v, i) => ({ id: `w${i}`, text: String(v), errorTag: "heat.thermometer" }));
      const choices = shuffle(mulberry32(hashString(q.id)), [{ id: "a", text: String(value) }, ...wrong]);
      return {
        ...base,
        minigame: "thermometer-read",
        hints: thermoHints(step, value),
        payload: { ...scale, value, ...(context ? { context: thermoContext(context)! } : {}), choices, answerId: "a" },
      };
    }
  }
}

/** Gom câu theo bộ đề, theo thứ tự xuất hiện. */
export function customSets(questions: CustomQuestion[]): CustomSet[] {
  const sets = new Map<string, CustomSet>();
  for (const q of questions) {
    const id = q.setId ?? "";
    let set = sets.get(id);
    if (!set) {
      set = { id, name: q.setName?.trim() || DEFAULT_SET_NAME, regionId: setRegionId(id), skillId: setSkillId(id), questions: [] };
      sets.set(id, set);
    }
    set.questions.push(q);
  }
  return [...sets.values()];
}

export const playableCount = (set: CustomSet) => set.questions.filter((q) => questionProblem(q) === null).length;

/** Dựng "Đảo Của Em": mỗi bộ đề đủ câu là một vùng mở sẵn; chưa bộ nào đủ thì trả về null (đảo chưa hiện). */
export function buildCustomSubject(questions: CustomQuestion[]): SubjectModule | null {
  const ready = customSets(questions).filter((s) => playableCount(s) >= CUSTOM_MIN);
  if (ready.length === 0) return null;
  const regions: Region[] = ready.map((s) => ({
    id: s.regionId,
    islandId: "cua-em",
    name: s.name,
    skills: [s.skillId],
    open: true,
    nodes: [
      { id: `${s.regionId}.practice-1`, kind: "practice", title: "Luyện tập 1" },
      { id: `${s.regionId}.practice-2`, kind: "practice", title: "Luyện tập 2" },
      { id: `${s.regionId}.practice-3`, kind: "practice", title: "Luyện tập 3" },
      { id: `${s.regionId}.challenge`, kind: "challenge", title: `Hộ Vệ ${s.regionId === CUSTOM_REGION_ID ? "Đảo Của Em" : s.name}` },
    ],
  }));
  return {
    id: "custom",
    island: { id: "cua-em", name: "Đảo Của Em", icon: "island-custom", color: "#ec4899", mapPosition: { x: 26, y: 22 } },
    skills: ready.map((s) => ({ id: s.skillId, name: s.name, tiers: [...TIERS] })),
    regions,
    lessons: [],
    items: ready.flatMap((s) => TIERS.flatMap((tier) => s.questions.map((q) => toItem(q, tier, s.skillId)))).filter((i): i is Item => i !== null),
  };
}

/** Câu đầu tiên của bộ (dải Chồi) dưới dạng Item — để "Chơi thử". */
export function previewItem(q: CustomQuestion): Item | null {
  return toItem(q, "choi", "custom.preview");
}

// ---------- Dán nhiều câu một lần ----------

export type PasteResult = { questions: CustomQuestion[]; errors: { line: number; text: string }[] };

const ORDER_SPLIT = /\s*(?:->|→)\s*/;
/** "thước: chìa khóa 3-8" — vật (theo tên), từ vạch 3 đến vạch 8. */
const RULER_PART = /^thước\s*:\s*(.+?)\s+(\d{1,2})\s*[-–]\s*(\d{1,2})$/iu;

/** "quy luật: táo, chuối, táo, [chuối]" — các ô ngăn bằng dấu phẩy, ô trong ngoặc vuông bị ẩn. */
const PATTERN_PART = /^quy\s*luật\s*:\s*(.+)$/iu;

/** "nhiệt kế: 37" — cột đỏ ở 37 độ; thang tự chọn theo số đọc (`scaleFor`). */
const TRACE_PART = /^tô\s*:\s*(\S)$/iu;
/** "tia số: 7" — thang nhỏ nhất mà 7 là một vạch không ghi số. */
const LINE_PART = /^tia\s*số\s*:\s*(\d{1,5})$/iu;
/** "ghép: m-è-o / é, e" — thẻ theo thứ tự, sau dấu / là thẻ nhiễu. */
/** "tô phân số: 3/4" (bánh chia 4) hoặc "tô phân số: 1/2 trên 8" (bánh chia 8). */
/** "thí nghiệm: nổi / khúc gỗ", "không hút / nhẫn vàng", "tan chảy / cây nến / gần lửa". */
const LAB_PART = /^thí\s*nghiệm\s*:\s*(nổi|chìm|hút|không\s*hút|tan(?:\s*chảy)?|không\s*tan(?:\s*chảy)?|trong\s*suốt|chắn\s*sáng|dẫn\s*điện|không\s*dẫn\s*điện|thấm(?:\s*nước)?|không\s*thấm(?:\s*nước)?)\s*\/\s*([^/]+?)(?:\s*\/\s*(gần\s*lửa|dưới\s*nắng))?$/iu;
/** "tô màu: quả bóng = đỏ; con mèo = vàng; ngôi sao" — đồ vật không có "=" thì để trống. */
const PAINT_PART = /^tô\s*màu\s*:\s*(.+)$/iu;
/** "vỗ tay: quả bóng bay" */
const CLAP_PART = /^vỗ\s*tay\s*:\s*(.+)$/iu;
/** "dấu câu: Mẹ ơi, con đi học nhé." */
const PUNCT_PART = /^dấu\s*câu\s*:\s*(.+)$/iu;
/** "vẽ theo mẫu: 3x3; 1,2 2,1 2,2[; đối xứng]" — hàng, cột đếm từ 1. */
const COPY_PART = /^vẽ\s*theo\s*mẫu\s*:\s*(\d)\s*[x×]\s*(\d)\s*;\s*((?:\d\s*,\s*\d\s*)+?)\s*(;\s*đối\s*xứng)?$/iu;
/** "khung mười: 8 + 5" | "khung mười: 7" | "khung mười: 6 → 10" (thêm cho đủ). */
const FRAME_PART = /^khung\s*m[ưu][ờo]i\s*:\s*(\d+)(?:\s*(\+|→|->|−|-)\s*(\d+))?$/iu;
/** "tìm chữ: mèo, vịt, thỏ" — bảng vuông vừa từ dài nhất. */
const WORDS_PART = /^tìm\s*chữ\s*:\s*(.+)$/iu;
/** "lập trình: 4x3; thỏ 3,1; cà rốt 1,4; đá 2,2 3,3" — hàng, cột tính từ 1. */
const CODE_PART = /^lập\s*trình\s*:\s*(\d)\s*[x×]\s*(\d)\s*;\s*thỏ\s*(\d)\s*,\s*(\d)\s*;\s*cà\s*rốt\s*(\d)\s*,\s*(\d)\s*(?:;\s*đá\s*((?:\d\s*,\s*\d\s*)+))?(;\s*trường)?$/iu;
/** "điểm khác: 3x3, 2 chỗ, con vật" (chủ đề: hình khối · con vật · hoa quả/trái cây · đồ chơi; bỏ trống = hình khối). */
const SPOT_PART = /^điểm\s*khác\s*:\s*(\d)\s*[x×]\s*(\d)\s*,\s*(\d)\s*chỗ(?:\s*,\s*(hình khối|hình|con vật|hoa quả|trái cây|đồ chơi|chữ cái|chữ))?$/iu;
const SPOT_THEME_WORDS: Record<string, SpotTheme> = { "hình khối": "shapes", hình: "shapes", "con vật": "animals", "hoa quả": "fruits", "trái cây": "fruits", "đồ chơi": "toys", "chữ cái": "letters", chữ: "letters" };
/** "xếp cỡ: 4 gấu bông / nhỏ trước", "xếp cỡ: 5 tháp / cao trước" (thấp/nhỏ trước = từ nhỏ đến lớn). */
const SIZE_PART = /^xếp\s*cỡ\s*:\s*(\d)\s*(.*?)\s*\/\s*(nhỏ|lớn|to|thấp|cao)\s*trước$/iu;
/** "chia đều: 12 / 3", "chia đều: 14 quả táo / 4 bạn". */
const SHARE_PART = /^chia\s*đều\s*:\s*(\d+)\s*([^/\d][^/]*?)?\s*\/\s*(\d+)(?:\s*bạn)?$/iu;
/** "lịch: 1/2027, ngày 15" · "lịch: 1/2027, từ 12, 3 ngày nữa" (hoặc "2 tuần trước") · "lịch: 1/2027, chủ nhật cuối cùng". */
const CAL_PART = /^lịch\s*:\s*(\d{1,2})\s*\/\s*(\d{4})\s*,\s*(.+)$/iu;
function parseCalendar(m: RegExpExecArray): CustomCalendar | null {
  const year = Number(m[2]);
  const month = Number(m[1]);
  const rest = m[3]!.trim().toLocaleLowerCase("vi");
  const day = /^ngày\s*(\d{1,2})$/u.exec(rest);
  if (day) return { year, month, ask: { kind: "weekday", day: Number(day[1]) } };
  const shift = /^từ\s*(?:ngày\s*)?(\d{1,2})\s*,\s*(\d{1,2})\s*(ngày|tuần)\s*(nữa|sau|trước)$/u.exec(rest);
  if (shift) {
    const n = Number(shift[2]) * (shift[3] === "tuần" ? 7 : 1);
    return { year, month, ask: { kind: "shift", from: Number(shift[1]), by: shift[4] === "trước" ? -n : n } };
  }
  const find = /^(.+?)\s+(đầu tiên|cuối cùng)$/u.exec(rest);
  const weekday = find ? WEEKDAYS.findIndex((w) => w.toLocaleLowerCase("vi") === find[1]) : -1;
  if (find && weekday >= 0) return { year, month, ask: { kind: "find", weekday, ...(find[2] === "cuối cùng" ? { last: true } : {}) } };
  return null;
}
/** "bản đồ: nhà em 3,1; chợ 3,4 / hướng: nhà em > chợ" (hướng 8: thêm 4 hướng chéo) hoặc "/ đi: nhà em, 2 bắc, 1 đông". Ô đánh số từ 1 (hàng, cột). */
const MAP_PART = /^bản\s*đồ\s*:\s*(.+?)\s*\/\s*(hướng(?:\s*8)?|đi)\s*:\s*(.+)$/iu;
function parseMap(m: RegExpExecArray): CustomMap | null {
  const places: CustomMap["places"] = [];
  for (const part of m[1]!.split(";")) {
    const pm = /^(.+?)\s+(\d+)\s*,\s*(\d+)$/u.exec(part.trim());
    if (!pm || Number(pm[2]) < 1 || Number(pm[3]) < 1) return null;
    places.push({ name: pm[1]!.trim(), at: [Number(pm[2]) - 1, Number(pm[3]) - 1] });
  }
  const index = (name: string) => places.findIndex((p) => p.name.toLocaleLowerCase("vi") === name.trim().toLocaleLowerCase("vi"));
  const rows = Math.max(3, ...places.map((p) => p.at[0] + 1));
  const cols = Math.max(3, ...places.map((p) => p.at[1] + 1));
  if (/^đi$/iu.test(m[2]!)) {
    const [start, ...legs] = m[3]!.split(",").map((s) => s.trim());
    const steps: { dir: "n" | "e" | "s" | "w"; n: number }[] = [];
    for (const leg of legs) {
      const lm = /^(\d+)\s*(?:ô\s*)?(?:về\s*phía\s*)?(bắc|nam|đông|tây)$/iu.exec(leg);
      if (!lm) return null;
      steps.push({ dir: DIR_WORDS[lm[2]!.toLocaleLowerCase("vi")]!, n: Number(lm[1]) });
    }
    return { cols, rows, places, ask: { kind: "walk", from: index(start ?? ""), steps } };
  }
  const dm = /^(.+?)\s*(?:>|→)\s*(.+)$/u.exec(m[3]!);
  if (!dm) return null;
  return { cols, rows, places, ask: { kind: "dir", from: index(dm[1]!), to: index(dm[2]!), ...(/8/.test(m[2]!) ? { eight: true } : {}) } };
}
/** "bóng nắng: sáng", "bóng nắng: chiều / tìm Mặt Trời". */
const SHADOW_PART = /^bóng\s*nắng\s*:\s*(sáng|trưa|chiều)(\s*\/\s*tìm\s*mặt\s*trời)?$/iu;
const SUN_OF_WORD: Record<string, CustomShadow["sun"]> = { sáng: "morning", trưa: "noon", chiều: "afternoon" };
/** "diện tích: 6", "diện tích: 6 / chu vi 14", "diện tích: 12 / lưới 6x4" (thứ tự hai phần sau tùy ý). */
const AREA_PART = /^diện\s*tích\s*:\s*(\d+)((?:\s*\/\s*(?:chu\s*vi\s*\d+|lưới\s*\d+\s*[x×]\s*\d+))*)$/iu;
/** "biểu đồ: táo 3, chuối 2, nho 5". */
const GRAPH_PART = /^biểu\s*đồ\s*:\s*(.+)$/iu;
const GRAPH_ROW = /^(.+?)\s+(\d+)$/u;
/** "dấu thanh: cá". */
const TONE_PART = /^dấu\s*thanh\s*:\s*(.+)$/iu;
/** "đặt: con mèo / dưới / cái bàn". */
const PLACE_PART = /^đặt\s*:\s*([^/]+?)\s*\/\s*(trên|dưới|trong|bên\s*cạnh|cạnh)\s*\/\s*(?:cái\s+)?(bàn|ghế|giường|hộp)$/iu;
const PLACE_WORDS: Record<string, PlaceId> = { bàn: "table", ghế: "chair", giường: "bed", hộp: "box" };
const SPOT_WORDS: Record<string, Spot> = { trên: "on", dưới: "under", trong: "in", "bên cạnh": "beside", cạnh: "beside" };
/** "cơ thể: mũi, tai, đầu gối". */
const BODY_PART_RE = /^cơ\s*thể\s*:\s*(.+)$/iu;
/** "bảng số: 41-70 / tìm 57" hoặc "bảng số: 1-30 / đếm thêm 5 (từ 3)". */
const CHART_PART = /^bảng\s*số\s*:\s*(\d+)\s*-\s*(\d+)\s*\/\s*(?:tìm\s*(\d+)|đếm\s*thêm\s*(\d+)(?:\s*từ\s*(\d+))?)$/iu;
/** "đường: ...., RZRR, .... / 1-1 / 3-4" (hàng-cột của nhà và trường, đếm từ 1). */
const PATH_PART = /^đường\s*:\s*([.ZRWXzrwx,\s]+?)(?:\s*\/\s*(\d)\s*-\s*(\d)\s*\/\s*(\d)\s*-\s*(\d))?$/iu;
/** "ghép hình: ngôi nhà / 1". */
const BUILD_PART = /^ghép\s*hình\s*:\s*([^/]+?)(?:\s*\/\s*(\d))?$/iu;
/** "cân: 7 kg / 1, 2, 2, 5". */
const BALANCE_PART = /^cân\s*:\s*(\d{1,4})\s*(kg|g)\s*\/\s*([\d\s,]+)$/iu;
/** "chọn hết: đúng, đúng / sai, sai". */
const PICK_PART = /^chọn\s*hết\s*:\s*([^/]+?)\s*\/\s*(.+)$/iu;
const FRACTION_PART = /^tô\s*phân\s*số\s*:\s*(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*trên\s*(\d{1,2}))?$/iu;
const SPELL_PART = /^ghép\s*:\s*([^/]+?)(?:\s*\/\s*(.*))?$/iu;
const COUNT_PART = /^đếm\s*:\s*(\d{1,2}(?:\s*\+\s*\d{1,2}){0,2})$/iu;
const MONEY_PART = /^trả\s*tiền\s*:\s*([\d.]+)\s*(?:đ|đồng)?$/iu;
const CLOCK_PART = /^đồng\s*hồ\s*:\s*(\d{1,2})\s*(?:(?::|h|giờ)\s*(\d{1,2})?)?\s*(?:phút)?$/iu;
const THERMO_PART = /^nhiệt\s*kế\s*:\s*(-?\d{1,3})\s*(?:°\s*C?|độ)?$/iu;

/** Vật trên thước theo tên gõ vào: "chìa khóa" khớp "chiếc chìa khóa". */
function rulerByName(name: string): string | undefined {
  const n = name.trim().toLocaleLowerCase("vi");
  return RULER_THINGS.find((t) => t.label === n || t.label.endsWith(` ${n}`))?.asset;
}
/** "Tên nhóm: thẻ, thẻ" — tên nhóm phải có chữ cái (để "7:30" vẫn là đáp án trắc nghiệm). */
const GROUP_PART = /^([^:]*\p{L}[^:]*):(.+)$/u;

/**
 * Mỗi dòng một câu, các phần ngăn bằng `|` hoặc Tab (dán từ Excel). Dòng bắt đầu bằng `#` bị bỏ qua.
 * - `Câu hỏi | đáp án đúng | sai | sai` → trắc nghiệm
 * - `Câu hỏi | Đúng` (hoặc `Sai`) → đúng/sai
 * - `Câu hỏi | = 12` → điền số
 * - `Câu hỏi | bước 1 -> bước 2 -> bước 3` → sắp xếp
 * - `Câu hỏi | mèo = cat | chó = dog` → nối cặp
 * - `Câu hỏi | Dưới nước: cá, tôm | Trên cạn: mèo, chó` → xếp vào nhóm (2–3 nhóm, thẻ ngăn bằng dấu phẩy)
 * - `Câu hỏi | thước: chìa khóa 3-8` → đọc thước (vật từ vạch 3 đến vạch 8; bỏ trống câu hỏi thì dùng câu mặc định)
 * - `Câu hỏi | quy luật: táo, chuối, táo, [chuối]` → tìm quy luật (ô trong ngoặc vuông bị ẩn; bỏ trống câu hỏi thì dùng câu mặc định)
 * - `Câu hỏi | đồng hồ: 7:30` (hoặc `7 giờ 30`) → chỉnh đồng hồ (bỏ trống câu hỏi thì dùng câu mặc định)
 * - `Câu hỏi | nhiệt kế: 37` → đọc nhiệt kế (thang tự chọn theo số đọc; bỏ trống câu hỏi thì dùng câu mặc định)
 * - `> Đoạn văn…` → đoạn văn đọc hiểu cho các câu trắc nghiệm/đúng-sai bên dưới; `>` trống để thôi
 * - `@en` → các câu bên dưới bằng tiếng Anh (đọc giọng Anh); `@vi` để trở lại tiếng Việt
 */
export function parsePastedQuestions(text: string, set?: { setId: string; setName: string }): PasteResult {
  const questions: CustomQuestion[] = [];
  const errors: PasteResult["errors"] = [];
  let passage = "";
  let english = false;
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    if (/^@(en|vi)$/i.test(line)) {
      english = line.toLowerCase() === "@en";
      return;
    }
    if (line.startsWith(">")) {
      passage = line.slice(1).trim().slice(0, PASSAGE_MAX);
      return;
    }
    const parts = line.split(/\s*[|\t]\s*/).map((p) => p.trim());
    const prompt = parts[0].slice(0, PROMPT_MAX);
    const rest = parts.slice(1).filter(Boolean).map((p) => p.slice(0, ANSWER_MAX));
    let q: CustomQuestion | null = null;
    const base = { id: crypto.randomUUID(), prompt, ...(set?.setId ? set : {}) };
    const ruler = rest.length === 1 ? RULER_PART.exec(rest[0]) : null;
    const thermo = rest.length === 1 ? THERMO_PART.exec(rest[0]) : null;
    const pattern = rest.length === 1 ? PATTERN_PART.exec(rest[0]) : null;
    const clock = rest.length === 1 ? CLOCK_PART.exec(rest[0]) : null;
    const money = rest.length === 1 ? MONEY_PART.exec(rest[0]) : null;
    const count = rest.length === 1 ? COUNT_PART.exec(rest[0]) : null;
    const trace = rest.length === 1 ? TRACE_PART.exec(rest[0]) : null;
    const lineM = rest.length === 1 ? LINE_PART.exec(rest[0]) : null;
    const lineScale = lineM ? lineScaleFor(Number(lineM[1])) : undefined;
    const spellM = rest.length === 1 ? SPELL_PART.exec(rest[0]) : null;
    const fracM = rest.length === 1 ? FRACTION_PART.exec(rest[0]) : null;
    const pickM = rest.length === 1 ? PICK_PART.exec(rest[0]) : null;
    const listOf = (text: string) => text.split(",").map((x) => x.trim()).filter(Boolean);
    const balM = rest.length === 1 ? BALANCE_PART.exec(rest[0]) : null;
    const buildM = rest.length === 1 ? BUILD_PART.exec(rest[0]) : null;
    const pathM = rest.length === 1 ? PATH_PART.exec(rest[0]) : null;
    const chartM = rest.length === 1 ? CHART_PART.exec(rest[0]) : null;
    const bodyM = rest.length === 1 ? BODY_PART_RE.exec(rest[0]) : null;
    const labM = rest.length === 1 ? LAB_PART.exec(rest[0]) : null;
    const placeM = rest.length === 1 ? PLACE_PART.exec(rest[0]) : null;
    const toneM = rest.length === 1 ? TONE_PART.exec(rest[0]) : null;
    const graphM = rest.length === 1 ? GRAPH_PART.exec(rest[0]) : null;
    const areaM = rest.length === 1 ? AREA_PART.exec(rest[0]) : null;
    const shadowM = rest.length === 1 ? SHADOW_PART.exec(rest[0]) : null;
    // Bản đồ dài hơn một đáp án thường: đọc phần chưa bị cắt (tối đa 200 ký tự).
    const full = parts.slice(1).filter(Boolean);
    const mapM = full.length === 1 ? MAP_PART.exec(full[0]!.slice(0, 200)) : null;
    const map = mapM ? parseMap(mapM) : null;
    const calM = rest.length === 1 ? CAL_PART.exec(rest[0]) : null;
    const calendar = calM ? parseCalendar(calM) : null;
    const shareM = rest.length === 1 ? SHARE_PART.exec(rest[0]) : null;
    const sizeM = rest.length === 1 ? SIZE_PART.exec(rest[0]) : null;
    const spotM = rest.length === 1 ? SPOT_PART.exec(rest[0]) : null;
    const codeM = rest.length === 1 ? CODE_PART.exec(rest[0]) : null;
    const wordsM = rest.length === 1 && !codeM ? WORDS_PART.exec(rest[0]!) : null;
    const frameM = rest.length === 1 && !codeM && !wordsM ? FRAME_PART.exec(rest[0]!) : null;
    const copyM = rest.length === 1 && !codeM && !wordsM && !frameM ? COPY_PART.exec(rest[0]!) : null;
    const punctM = rest.length === 1 && !codeM && !wordsM && !frameM && !copyM ? PUNCT_PART.exec(rest[0]!) : null;
    const clapM = rest.length === 1 && !codeM && !wordsM && !frameM && !copyM && !punctM ? CLAP_PART.exec(rest[0]!) : null;
    const paintM = rest.length === 1 && !codeM && !wordsM && !frameM && !copyM && !punctM && !clapM ? PAINT_PART.exec(rest[0]!) : null;
    const paint: CustomPaint | null = paintM
      ? {
          things: paintM[1]!.split(";").map((x) => x.trim()).filter(Boolean).map((x) => {
            const [name, color] = x.split("=").map((y) => y.trim());
            return { name: name!, color: color ? (PAINT_WORDS[color.toLocaleLowerCase("vi").replace(/\s+/g, " ")] ?? null) : null };
          }),
        }
      : null;
    if (paint) {
      // Tên màu viết bằng tiếng Anh (red, blue…) → câu tiếng Anh.
      const words = [...paintM![1]!.matchAll(/=\s*([^;]+)/gu)].map((m) => m[1]!.trim().toLowerCase());
      const en = words.length > 0 && words.every((w) => (PAINT_COLORS as readonly string[]).includes(w)) ? ("en-US" as const) : undefined;
      q = { ...base, prompt: prompt || paintPrompt(paint, en), kind: "paint", answers: [], paint, ...(en ? { lang: en } : {}) };
    } else if (clapM) {
      const clap: CustomClap = { text: clapM[1]!.trim() };
      q = { ...base, prompt: prompt || clapPrompt(clap), kind: "clap", answers: [], clap };
    } else if (punctM) {
      q = { ...base, prompt: prompt || PUNCT_PROMPT, kind: "punct", answers: [], punct: { text: punctM[1]!.trim() } };
    } else if (copyM) {
      const cells = [...copyM[3]!.matchAll(/(\d)\s*,\s*(\d)/g)].map((m) => [Number(m[1]) - 1, Number(m[2]) - 1] as [number, number]);
      const copy: CustomCopy = { cols: Number(copyM[1]), rows: Number(copyM[2]), cells, ...(copyM[4] ? { mirror: true as const } : {}) };
      q = { ...base, prompt: prompt || (copy.mirror ? MIRROR_PROMPT : COPY_PROMPT), kind: "copy", answers: [], copy };
    } else if (frameM) {
      const a = Number(frameM[1]);
      const op = frameM[2];
      const b = Number(frameM[3]);
      const frame: CustomFrame = !op ? { given: 0, target: a } : op === "+" ? { given: a, target: a + b } : op === "−" || op === "-" ? { given: a, target: a - b, take: true } : { given: a, target: b };
      q = { ...base, prompt: prompt || framePrompt(frame), kind: "frame", answers: [], frame };
    } else if (wordsM) {
      const list = wordsM[1]!.split(/[,;]/).map((x) => x.trim()).filter(Boolean);
      const words: CustomWords = { list, size: wordsSize(list), seed: hashString(rest[0]!) % 100000 };
      q = { ...base, prompt: prompt || WORDS_PROMPT, kind: "words", answers: [], words };
    } else if (codeM) {
      const n = codeM.slice(1, 7).map(Number);
      const walls = [...(codeM[7] ?? "").matchAll(/(\d)\s*,\s*(\d)/g)].map((m) => [Number(m[1]) - 1, Number(m[2]) - 1] as [number, number]);
      const code: CustomCode = { cols: n[0]!, rows: n[1]!, start: [n[2]! - 1, n[3]! - 1], goal: [n[4]! - 1, n[5]! - 1], walls, ...(codeM[8] ? { scene: "school" as const } : {}) };
      q = { ...base, prompt: prompt || (code.scene ? CODE_SCHOOL_PROMPT : CODE_PROMPT), kind: "code", answers: [], code };
    } else if (spotM) {
      const spot: CustomSpot = { cols: Number(spotM[1]), rows: Number(spotM[2]), diffs: Number(spotM[3]), theme: SPOT_THEME_WORDS[(spotM[4] ?? "hình").toLowerCase()] ?? "shapes", seed: hashString(rest[0]!) % 100000 };
      q = { ...base, prompt: prompt || spotPrompt(spot.diffs), kind: "spot", answers: [], spot };
    } else if (sizeM) {
      const tower = /^tháp$/iu.test(sizeM[2]!.trim());
      const size: CustomSize = { count: Number(sizeM[1]), order: /nhỏ|thấp/iu.test(sizeM[3]!) ? "small-first" : "big-first", ...(tower ? { tower: true } : sizeM[2]!.trim() ? { name: sizeM[2]!.trim() } : {}) };
      q = { ...base, prompt: prompt || sizePrompt(size), kind: "size", answers: [], size };
    } else if (shareM) {
      const share: CustomShare = { total: Number(shareM[1]), groups: Number(shareM[3]), ...(shareM[2]?.trim() ? { name: shareM[2].trim() } : {}) };
      q = { ...base, prompt: prompt || sharePrompt(share), kind: "share", answers: [], share };
    } else if (calM) {
      q = calendar ? { ...base, prompt: prompt || calendarPrompt(calendar), kind: "calendar", answers: [], calendar } : { ...base, prompt: prompt || "Lịch", kind: "calendar", answers: [] };
    } else if (mapM) {
      q = map ? { ...base, prompt: prompt || mapPrompt(map), kind: "map", answers: [], map } : { ...base, prompt: prompt || "Bản đồ", kind: "map", answers: [] };
    } else if (shadowM) {
      const shadow: CustomShadow = { sun: SUN_OF_WORD[shadowM[1]!.toLocaleLowerCase("vi")]!, ...(shadowM[2] ? { ask: "sun" as const } : {}) };
      q = { ...base, prompt: prompt || shadowPrompt(shadow, "cái cây"), kind: "shadow", answers: [], shadow };
    } else if (areaM) {
      const per = /chu\s*vi\s*(\d+)/iu.exec(areaM[2]!);
      const grid = /lưới\s*(\d+)\s*[x×]\s*(\d+)/iu.exec(areaM[2]!);
      const area: CustomArea = { cols: grid ? Number(grid[1]) : AREA_DEFAULT_GRID.cols, rows: grid ? Number(grid[2]) : AREA_DEFAULT_GRID.rows, area: Number(areaM[1]), ...(per ? { perimeter: Number(per[1]) } : {}) };
      q = { ...base, prompt: prompt || areaPrompt(area), kind: "area", answers: [], area };
    } else if (graphM) {
      const parts = graphM[1]!.split(",").map((x) => GRAPH_ROW.exec(x.trim()));
      const rows = parts.every(Boolean) ? parts.map((m) => ({ name: m![1]!.trim(), count: Number(m![2]) })) : [];
      q = { ...base, prompt: prompt || GRAPH_PROMPT, kind: "graph", answers: [], graph: { rows } };
    } else if (toneM) {
      q = { ...base, prompt: prompt || TONE_PROMPT, kind: "tone", answers: [], tone: { word: toneM[1]!.trim() } };
    } else if (placeM) {
      const place: CustomPlace = { name: placeM[1]!.trim(), place: PLACE_WORDS[placeM[3]!.toLocaleLowerCase("vi")]!, where: SPOT_WORDS[placeM[2]!.toLocaleLowerCase("vi").replace(/\s+/g, " ")]! };
      q = { ...base, prompt: prompt || PLACE_PROMPT, kind: "place", answers: [], place };
    } else if (labM) {
      const word = labM[1]!.toLocaleLowerCase("vi").replace(/\s+/g, " ");
      const kind = word === "nổi" || word === "chìm" ? "float" : word.includes("hút") ? "magnet" : word.includes("sáng") || word.includes("suốt") ? "light" : word.includes("điện") ? "circuit" : word.includes("thấm") ? "absorb" : "melt";
      const yes = !word.startsWith("không") && word !== "chìm" && word !== "chắn sáng";
      const lab: CustomLab = { lab: kind, name: labM[2]!.trim(), yes, ...(kind === "melt" && labM[3]?.toLocaleLowerCase("vi").startsWith("gần") ? { heat: "fire" as const } : {}) };
      q = { ...base, prompt: prompt || labPrompt(lab), kind: "lab", answers: [], lab };
    } else if (bodyM) {
      const parts = listOf(bodyM[1]!).map((x) => findBodyPart(x) ?? x);
      q = { ...base, prompt: prompt || BODY_PROMPT, kind: "body", answers: [], body: { parts } };
    } else if (chartM) {
      const from = Number(chartM[1]);
      const rows = (Number(chartM[2]) - from + 1) / 10;
      const step = Number(chartM[4]);
      const chart: CustomChart = chartM[3] ? { from, rows, find: Number(chartM[3]) } : { from, rows, skip: { start: chartM[5] ? Number(chartM[5]) : chartDefaultStart(from, step), step } };
      q = { ...base, prompt: prompt || chartPrompt(chart), kind: "chart", answers: [], chart };
    } else if (pathM) {
      const rows = listOf(pathM[1]!).map((r) => r.toUpperCase().replace(/\s/g, ""));
      const at = (i: number): [number, number] | undefined => (pathM[i] ? [Number(pathM[i]) - 1, Number(pathM[i + 1]) - 1] : undefined);
      const path: CustomPath = { rows, start: at(2) ?? [0, 0], goal: at(4) ?? [rows.length - 1, (rows[0]?.length ?? 1) - 1] };
      q = { ...base, prompt: prompt || PATH_PROMPT, kind: "path", answers: [], path };
    } else if (buildM) {
      const picture = buildM[1]!.trim().toLocaleLowerCase("vi");
      q = { ...base, prompt: prompt || buildPrompt(picture), kind: "build", answers: [], build: { picture, spares: buildM[2] ? Number(buildM[2]) : 0 } };
    } else if (balM) {
      const unit = balM[2]!.toLowerCase() as "kg" | "g";
      const mass = Number(balM[1]);
      q = { ...base, prompt: prompt || balancePrompt(mass, unit), kind: "balance", answers: [], balance: { mass, unit, weights: listOf(balM[3]!).map(Number) } };
    } else if (pickM) {
      q = { ...base, prompt: prompt || PICK_PROMPT, kind: "pick", answers: [], pick: { right: listOf(pickM[1]!), wrong: listOf(pickM[2]!) } };
    } else if (fracM) {
      const [num, den] = [Number(fracM[1]), Number(fracM[2])];
      const fraction: FractionTask = { parts: fracM[3] ? Number(fracM[3]) : den, num, den, shape: "circle" };
      q = { ...base, prompt: prompt || fractionPrompt(fraction), kind: "fraction", answers: [], fraction };
    } else if (spellM) {
      q = { ...base, prompt: prompt || SPELL_PROMPT, kind: "spell", answers: [], spell: { letters: splitSpell(spellM[1]!), distractors: splitSpell(spellM[2] ?? "") } };
    } else if (lineScale) {
      const target = Number(lineM![1]);
      q = { ...base, prompt: prompt || linePrompt(target), kind: "line", answers: [], line: { min: lineScale.min, max: lineScale.max, step: lineScale.step, target } };
    } else if (trace) {
      const letter = trace[1]!;
      q = { ...base, prompt: prompt || tracePrompt(letter), kind: "trace", answers: [], trace: { letter } };
    } else if (count) {
      q = { ...base, prompt: prompt || COUNT_PROMPT, kind: "count", answers: [], count: { counts: count[1]!.split("+").map((x) => Number(x.trim())) } };
    } else if (money) {
      const price = Number(money[1]!.replace(/\./g, ""));
      q = { ...base, prompt: prompt || `Chạm vào tờ tiền để trả đúng ${moneyText(price)} nhé!`, kind: "money", answers: [], money: { price, notes: walletFor(price) } };
    } else if (clock) {
      const time = { hour: Number(clock[1]), minute: Number(clock[2] ?? 0) };
      q = { ...base, prompt: prompt || clockPrompt(time), kind: "clock", answers: [], clock: time };
    } else if (pattern) {
      const parts = pattern[1]!.split(/\s*,\s*/).map((c) => c.trim());
      const hidden = parts.map((c, j) => (/^\[.*\]$/.test(c) ? j : -1)).filter((j) => j >= 0);
      const answers = parts.map((c) => c.replace(/^\[\s*|\s*\]$/g, ""));
      q = { ...base, prompt: prompt || PATTERN_PROMPT, kind: "pattern", answers, ...(hidden.length === 1 ? { patternGap: hidden[0] } : {}) };
    } else if (thermo) {
      const value = Number(thermo[1]);
      const scale = scaleFor(value);
      q = { ...base, prompt: prompt || THERMO_PROMPT, kind: "thermo", answers: [], thermo: scale ? { ...scale, value } : { min: 0, max: 0, step: 1, value } };
    } else if (ruler) {
      const [, name, from, to] = ruler;
      const asset = rulerByName(name) ?? "";
      const start = Number(from);
      q = { ...base, prompt: prompt || rulerPrompt(name.trim().toLocaleLowerCase("vi")), kind: "ruler", answers: [], ruler: { asset, start, length: Number(to) - start } };
    } else if (rest.length === 1 && rest[0].startsWith("=")) {
      q = { ...base, kind: "number", answers: [rest[0].slice(1).trim()] };
    } else if (rest.length === 1 && /^(đúng|sai)$/i.test(rest[0])) {
      q = { ...base, kind: "truefalse", answers: [/^đúng$/i.test(rest[0]) ? TRUE : FALSE] };
    } else if (rest.length === 1 && ORDER_SPLIT.test(rest[0])) {
      q = { ...base, kind: "order", answers: rest[0].split(ORDER_SPLIT).map((s) => s.trim()).filter(Boolean) };
    } else if (rest.length >= 2 && rest.every((p) => /^[^=]+=[^=]+$/.test(p))) {
      q = { ...base, kind: "pairs", answers: [], pairs: rest.map((p) => { const [left, right] = p.split("="); return { left: left.trim(), right: right.trim() }; }) };
    } else if (rest.length >= 2 && rest.length <= MAX_GROUPS && rest.every((p) => GROUP_PART.test(p))) {
      const groups = rest.map((p) => {
        const [, name, cards] = GROUP_PART.exec(p)!;
        return { name: name.trim(), items: cards.split(/\s*[,;]\s*/).map((c) => c.trim()).filter(Boolean) };
      });
      q = { ...base, kind: "groups", answers: [], groups };
    } else if (rest.length >= 2) {
      q = { ...base, kind: "choice", answers: rest.slice(0, 4) };
    }
    if (q && passage && KIND_HAS_PASSAGE[q.kind ?? "choice"]) q.passage = passage;
    if (q && english) q.lang = "en-US";
    if (q && questionProblem(q) === null) questions.push(q);
    else errors.push({ line: i + 1, text: line });
  });
  return { questions, errors };
}

// ---------- Bộ mẫu ----------

const sample = (setId: string, setName: string, qs: Omit<CustomQuestion, "id" | "setId" | "setName">[]) => ({
  name: setName,
  questions: qs.map((q, i): CustomQuestion => ({ ...q, id: `${setId}-${i + 1}`, setId, setName })),
});

const MUOP = "Bé Na có một chú mèo tên là Mướp. Mướp có bộ lông vằn vàng như quả cam. Sáng nào Mướp cũng nằm sưởi nắng bên cửa sổ. Tối đến, Mướp đi rình bắt chuột. Bé Na rất yêu chú mèo nhỏ.";

/** Bộ đề mẫu để phụ huynh/giáo viên bắt đầu nhanh (thêm vào rồi sửa tùy ý). */
export const SAMPLE_SETS = [
  sample("mau-the-gioi", "Thế giới quanh em", [
    { kind: "choice", prompt: "Con vật nào biết bay?", answers: ["Con chim", "Con cá", "Con mèo"], image: "bird" },
    { kind: "truefalse", prompt: "Cá sống dưới nước.", answers: [TRUE], image: "fish" },
    { kind: "truefalse", prompt: "Mặt Trời mọc vào ban đêm.", answers: [FALSE], image: "sun" },
    { kind: "number", prompt: "Một tuần có mấy ngày?", answers: ["7"] },
    { kind: "order", prompt: "Xếp lại một buổi sáng của em", answers: ["Thức dậy", "Đánh răng", "Ăn sáng", "Đi học"] },
    { kind: "pairs", prompt: "Nối con vật với tiếng kêu", answers: [], pairs: [{ left: "Con mèo", right: "Meo meo" }, { left: "Con chó", right: "Gâu gâu" }, { left: "Con gà", right: "Ò ó o" }] },
    { kind: "choice", prompt: "Quả nào có màu vàng?", answers: ["Quả chuối", "Quả dưa hấu", "Quả táo đỏ"], image: "banana" },
    { kind: "number", prompt: "Con mèo có mấy chân?", answers: ["4"], image: "cat" },
    { kind: "groups", prompt: "Con nào sống dưới nước, con nào sống trên cạn?", answers: [], groups: [{ name: "Dưới nước", items: ["Con cá", "Con cua"], images: ["fish", "crab"] }, { name: "Trên cạn", items: ["Con mèo", "Con gà", "Con chó"], images: ["cat", "chicken", "dog"] }] },
    { kind: "pattern", prompt: PATTERN_PROMPT, answers: ["mèo", "chó", "mèo", "chó", "mèo", "chó"], patternGap: 5, patternImages: ["cat", "dog", "cat", "dog", "cat", "dog"] },
    { kind: "ruler", prompt: rulerPrompt("chiếc lá"), answers: [], ruler: { asset: "leaf", start: 0, length: 6 } },
    { kind: "thermo", prompt: "Trời nắng buổi trưa nóng bao nhiêu độ C?", answers: [], thermo: { min: 0, max: 50, step: 1, value: 33, context: "sun" } },
    { kind: "clock", prompt: "Em thức dậy lúc 6 giờ 30 phút. Chỉnh đồng hồ nhé!", answers: [], clock: { hour: 6, minute: 30 } },
    { kind: "count", prompt: "Có tất cả bao nhiêu con vịt? Chạm vào từng con để đếm nhé!", answers: [], image: "duck", count: { counts: [3, 2] } },
    { kind: "money", prompt: "Mua ổ bánh mì giá 8.000 đồng. Chạm vào tờ tiền để trả đúng nhé!", answers: [], image: "bread", money: { price: 8000, notes: [1000, 2000, 5000, 10000] } },
    { kind: "line", prompt: "Số 7 nằm ở vạch nào trên tia số? Chạm vào vạch đó nhé!", answers: [], line: { min: 0, max: 10, step: 1, target: 7 } },
    { kind: "paint", prompt: "Tô quả táo màu đỏ, chiếc lá màu xanh lá nhé!", answers: [], paint: { things: [{ name: "quả táo", color: "red", image: "apple" }, { name: "chiếc lá", color: "green", image: "leaf" }, { name: "ngôi sao", color: null, image: "star" }] } },
    { kind: "clap", prompt: clapPrompt({ text: "quả bóng bay" }), answers: [], image: "balloon", clap: { text: "quả bóng bay" } },
    { kind: "punct", prompt: PUNCT_PROMPT, answers: [], punct: { text: "Mẹ ơi, con đi học nhé." } },
    { kind: "copy", prompt: MIRROR_PROMPT, answers: [], copy: { cols: 4, rows: 3, cells: [[0, 1], [1, 0], [1, 1], [2, 1]], mirror: true } },
    { kind: "frame", prompt: framePrompt({ given: 7, target: 10 }), answers: [], frame: { given: 7, target: 10 } },
    { kind: "words", prompt: WORDS_PROMPT, answers: [], words: { list: ["mèo", "vịt", "thỏ"], size: 5, seed: 2027 } },
    { kind: "code", prompt: CODE_PROMPT, answers: [], code: { cols: 4, rows: 3, start: [2, 0], goal: [0, 3], walls: [[1, 1], [2, 2]] } },
    { kind: "spot", prompt: spotPrompt(2), answers: [], spot: { cols: 3, rows: 3, diffs: 2, theme: "animals", seed: 2026 } },
    { kind: "size", prompt: sizePrompt({ count: 4, order: "small-first", tower: true }), answers: [], size: { count: 4, order: "small-first", tower: true } },
    { kind: "share", prompt: sharePrompt({ total: 12, groups: 4 }), answers: [], share: { total: 12, groups: 4 } },
    { kind: "calendar", prompt: "Hôm nay là ngày 12. Một tuần nữa là ngày nào? Chạm vào ngày đó trên lịch.", answers: [], calendar: { year: 2027, month: 1, ask: { kind: "shift", from: 12, by: 7 } } },
    { kind: "map", prompt: "Nhìn bản đồ: chợ ở phía nào của nhà em?", answers: [], map: { cols: 4, rows: 3, places: [{ name: "nhà em", at: [2, 0] }, { name: "chợ", at: [2, 3] }, { name: "trường học", at: [0, 0] }], ask: { kind: "dir", from: 0, to: 1 } } },
    { kind: "shadow", prompt: shadowPrompt({ sun: "afternoon" }, "cái cây"), answers: [], shadow: { sun: "afternoon" } },
    { kind: "area", prompt: areaPrompt({ cols: 8, rows: 5, area: 6, perimeter: 14 }), answers: [], area: { cols: 8, rows: 5, area: 6, perimeter: 14 } },
    { kind: "graph", prompt: GRAPH_PROMPT, answers: [], graph: { rows: [{ name: "táo", count: 4, image: "apple" }, { name: "chuối", count: 2, image: "banana" }, { name: "nho", count: 5, image: "grapes" }] } },
    { kind: "tone", prompt: "Con gì kêu “meo meo”? Chọn dấu thanh cho tên nó nhé!", answers: [], image: "cat", tone: { word: "mèo" } },
    { kind: "place", prompt: PLACE_PROMPT, answers: [], image: "cat", place: { name: "con mèo", place: "table", where: "under" } },
    { kind: "lab", prompt: "Đưa nam châm lại gần con ốc sắt: có bị hút không? Em đoán rồi chạm nút nhé!", answers: [], image: "nail", lab: { lab: "magnet", name: "con ốc sắt", yes: true } },
    { kind: "body", prompt: BODY_PROMPT, answers: [], body: { parts: ["nose", "shoulder", "knee"] } },
    { kind: "chart", prompt: "Đếm thêm 5: tô các số 5, 10, 15… trên bảng, rồi bấm Xong.", answers: [], chart: { from: 1, rows: 3, skip: { start: 5, step: 5 } } },
    { kind: "path", prompt: PATH_PROMPT, answers: [], path: { rows: [".....", "RRZRR", "W...X", "....."], start: [0, 0], goal: [3, 4] } },
    { kind: "build", prompt: "Ghép các hình thành chiếc ô tô nhé! Chạm một hình, rồi chạm vào chỗ của nó.", answers: [], build: { picture: "chiếc ô tô", spares: 1 } },
    { kind: "balance", prompt: "Con mèo nặng 4 kg. Đặt quả cân cho cân thăng bằng nhé!", answers: [], image: "cat", balance: { mass: 4, unit: "kg", weights: [1, 2, 2, 5] } },
    { kind: "fraction", prompt: "Mẹ cắt cái bánh thành 4 miếng bằng nhau, em ăn 1 miếng. Tô màu phần em đã ăn nhé!", answers: [], fraction: { parts: 4, num: 1, den: 4, shape: "circle" } },
  ]),
  sample("mau-tieng-viet", "Tiếng Việt lớp 1", [
    { kind: "trace", prompt: "Tô chữ b nhé — b là bờ trong “bà”, “bé”!", answers: [], trace: { letter: "b" } },
    { kind: "pick", prompt: "Chọn TẤT CẢ từ chỉ con vật, rồi bấm Xong.", answers: [], pick: { right: ["con mèo", "con cá", "con chim"], wrong: ["cái bàn", "quả cam"] } },
    { kind: "spell", prompt: "Con gì kêu meo meo? Ghép tên con vật nhé!", answers: [], image: "cat", spell: { letters: ["m", "è", "o"], distractors: ["é", "e"] } },
    { kind: "choice", prompt: "Từ nào viết đúng chính tả?", answers: ["con nghé", "con ngé", "con nghẹ"] },
    { kind: "choice", prompt: "Chữ nào đứng đầu từ “bóng”?", answers: ["b", "d", "p"], image: "ball" },
    { kind: "truefalse", prompt: "“Mẹ” có dấu nặng.", answers: [TRUE] },
    { kind: "order", prompt: "Xếp thành câu đúng", answers: ["Em", "yêu", "mẹ", "lắm"] },
    { kind: "pairs", prompt: "Nối từ trái nghĩa", answers: [], pairs: [{ left: "to", right: "nhỏ" }, { left: "cao", right: "thấp" }, { left: "nóng", right: "lạnh" }] },
    { kind: "number", prompt: "Từ “hoa” có mấy chữ cái?", answers: ["3"] },
    { kind: "choice", prompt: "Từ nào chỉ con vật?", answers: ["con thỏ", "cái bàn", "quả cam"], image: "rabbit" },
  ]),
  sample("mau-doc-hieu", "Đọc hiểu: Chú mèo Mướp", [
    { kind: "choice", prompt: "Chú mèo của bé Na tên là gì?", answers: ["Mướp", "Mun", "Miu"], passage: MUOP },
    { kind: "choice", prompt: "Bộ lông của Mướp giống màu quả gì?", answers: ["quả cam", "quả chuối", "quả nho"], passage: MUOP },
    { kind: "choice", prompt: "Mướp nằm sưởi nắng ở đâu?", answers: ["bên cửa sổ", "dưới gầm giường", "trên mái nhà"], passage: MUOP },
    { kind: "truefalse", prompt: "Tối đến, Mướp đi rình bắt chuột.", answers: [TRUE], passage: MUOP },
    { kind: "truefalse", prompt: "Mướp nằm sưởi nắng vào buổi tối.", answers: [FALSE], passage: MUOP },
    { kind: "choice", prompt: "Bé Na thấy thế nào về Mướp?", answers: ["rất yêu Mướp", "sợ Mướp", "không thích Mướp"], passage: MUOP },
  ]),
];

// ---------- File chia sẻ ----------

const FILE_FORMAT = "qdtt-questions";

const SharedQuestionSchema = z.object({
  id: z.string().min(1),
  prompt: z.string().trim().min(1).max(PROMPT_MAX),
  answers: z.array(z.string().max(ANSWER_MAX)).max(PATTERN_MAX),
  image: z.string().min(1).max(40).optional(),
  kind: z.enum(CUSTOM_KINDS).optional(),
  pairs: z
    .array(
      z.object({
        left: z.string().max(ANSWER_MAX),
        right: z.string().max(ANSWER_MAX),
        leftImage: z.string().min(1).max(40).optional(),
        rightImage: z.string().min(1).max(40).optional(),
      }),
    )
    .max(6)
    .optional(),
  groups: z
    .array(
      z.object({
        name: z.string().max(ANSWER_MAX),
        items: z.array(z.string().max(ANSWER_MAX)).max(MAX_GROUP_CARDS),
        images: z.array(z.string().min(1).max(40).nullable()).max(MAX_GROUP_CARDS).optional(),
      }),
    )
    .max(MAX_GROUPS)
    .optional(),
  ruler: z.object({ asset: z.string().min(1).max(40), start: z.number(), length: z.number() }).optional(),
  thermo: z.object({ min: z.number(), max: z.number(), step: z.number(), value: z.number(), context: z.string().min(1).max(40).optional() }).optional(),
  clock: z.object({ hour: z.number(), minute: z.number(), both: z.boolean().optional() }).optional(),
  money: z.object({ price: z.number(), notes: z.array(z.number()).max(6) }).optional(),
  count: z.object({ counts: z.array(z.number()).max(3) }).optional(),
  trace: z.object({ letter: z.string().min(1).max(2) }).optional(),
  line: z.object({ min: z.number(), max: z.number(), step: z.number(), target: z.number() }).optional(),
  spell: z.object({ letters: z.array(z.string().max(3)).max(8), distractors: z.array(z.string().max(3)).max(4) }).optional(),
  fraction: z.object({ parts: z.number(), num: z.number(), den: z.number(), shape: z.enum(["circle", "bar"]) }).optional(),
  punct: z.object({ text: z.string().max(200) }).optional(),
  clap: z.object({ text: z.string().max(80) }).optional(),
  paint: z.object({ things: z.array(z.object({ name: z.string().max(30), color: z.enum(PAINT_COLORS).nullable(), image: z.string().max(60).optional() })).max(6) }).optional(),
  copy: z.object({ cols: z.number().int(), rows: z.number().int(), cells: z.array(z.tuple([z.number().int(), z.number().int()])).max(36), mirror: z.literal(true).optional() }).optional(),
  frame: z.object({ given: z.number().int(), target: z.number().int(), take: z.literal(true).optional() }).optional(),
  words: z.object({ list: z.array(z.string().max(20)).max(5), size: z.number().int(), seed: z.number().int() }).optional(),
  code: z.object({ cols: z.number().int(), rows: z.number().int(), start: z.tuple([z.number().int(), z.number().int()]), goal: z.tuple([z.number().int(), z.number().int()]), walls: z.array(z.tuple([z.number().int(), z.number().int()])).max(30), scene: z.literal("school").optional() }).optional(),
  spot: z.object({ cols: z.number().int(), rows: z.number().int(), diffs: z.number().int(), theme: z.enum(["shapes", "animals", "fruits", "toys", "letters"]), seed: z.number().int() }).optional(),
  size: z.object({ count: z.number().int(), order: z.enum(["small-first", "big-first"]), tower: z.boolean().optional(), name: z.string().max(30).optional() }).optional(),
  share: z.object({ total: z.number().int(), groups: z.number().int(), name: z.string().max(30).optional() }).optional(),
  calendar: z
    .object({
      year: z.number().int(),
      month: z.number().int(),
      ask: z.union([
        z.object({ kind: z.literal("weekday"), day: z.number().int() }),
        z.object({ kind: z.literal("shift"), from: z.number().int(), by: z.number().int() }),
        z.object({ kind: z.literal("find"), weekday: z.number().int(), last: z.boolean().optional() }),
      ]),
    })
    .optional(),
  map: z
    .object({
      cols: z.number().int(),
      rows: z.number().int(),
      places: z.array(z.object({ name: z.string().max(30), at: z.tuple([z.number().int(), z.number().int()]), image: z.string().max(60).optional() })).max(MAP_PLACES_MAX),
      ask: z.union([
        z.object({ kind: z.literal("dir"), from: z.number().int(), to: z.number().int(), eight: z.boolean().optional() }),
        z.object({ kind: z.literal("walk"), from: z.number().int(), steps: z.array(z.object({ dir: z.enum(["n", "e", "s", "w"]), n: z.number().int() })).max(3) }),
      ]),
    })
    .optional(),
  shadow: z.object({ sun: z.enum(["morning", "noon", "afternoon"]), ask: z.enum(["shadow", "sun"]).optional(), name: z.string().max(30).optional() }).optional(),
  area: z.object({ cols: z.number().int(), rows: z.number().int(), area: z.number().int(), perimeter: z.number().int().optional() }).optional(),
  graph: z.object({ rows: z.array(z.object({ name: z.string().max(GRAPH_NAME_MAX), count: z.number().int(), image: z.string().max(60).optional() })).max(GRAPH_ROWS_MAX) }).optional(),
  tone: z.object({ word: z.string().max(8) }).optional(),
  place: z.object({ name: z.string().max(PLACE_NAME_MAX), place: z.enum(PLACE_IDS), where: z.enum(SPOTS) }).optional(),
  lab: z.object({ lab: z.enum(LAB_KINDS), name: z.string().max(LAB_NAME_MAX), yes: z.boolean(), heat: z.enum(["sun", "fire"]).optional() }).optional(),
  body: z.object({ parts: z.array(z.string().max(20)).max(8) }).optional(),
  chart: z.object({ from: z.number(), rows: z.number(), find: z.number().optional(), skip: z.object({ start: z.number(), step: z.number() }).optional() }).optional(),
  path: z.object({ rows: z.array(z.string().max(PATH_MAX)).max(PATH_MAX), start: z.tuple([z.number(), z.number()]), goal: z.tuple([z.number(), z.number()]), goalAsset: z.string().max(40).optional() }).optional(),
  build: z.object({ picture: z.string().max(40), spares: z.number() }).optional(),
  balance: z.object({ mass: z.number(), unit: z.enum(["kg", "g"]), weights: z.array(z.number()).max(8) }).optional(),
  pick: z.object({ right: z.array(z.string().max(ANSWER_MAX)).max(PICK_MAX), wrong: z.array(z.string().max(ANSWER_MAX)).max(PICK_MAX) }).optional(),
  patternGap: z.number().int().min(0).max(20).optional(),
  patternImages: z.array(z.string().min(1).max(40).nullable()).max(PATTERN_MAX).optional(),
  setId: z.string().min(1).max(40).optional(),
  answerImages: z.array(z.string().min(1).max(40).nullable()).max(6).optional(),
  pictureOnly: z.boolean().optional(),
  passage: z.string().max(PASSAGE_MAX).optional(),
  lang: z.literal("en-US").optional(),
  setName: z.string().min(1).max(60).optional(),
});

const QuestionFileSchema = z.object({
  format: z.literal(FILE_FORMAT),
  version: z.union([z.literal(1), z.literal(2)]),
  questions: z.array(SharedQuestionSchema).max(1000),
});

/** Bộ đề thầy cô chia sẻ cho lớp trên mạng (dữ liệu từ máy chủ): giữ câu hợp lệ, bỏ phần còn lại — không bao giờ lỗi. */
export function parseSharedQuestions(data: unknown): CustomQuestion[] {
  if (!Array.isArray(data)) return [];
  return data.slice(0, 1000).flatMap((q) => {
    const r = SharedQuestionSchema.safeParse(q);
    return r.success && questionProblem(r.data) !== "prompt" ? [r.data] : [];
  });
}

/** Nội dung file .json để chia sẻ bộ câu hỏi. */
export function exportQuestions(questions: CustomQuestion[]): string {
  return JSON.stringify({ format: FILE_FORMAT, version: 2, questions }, null, 2);
}

export function parseQuestionsFile(text: string): { ok: true; value: CustomQuestion[] } | { ok: false; error: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "not-json" };
  }
  const r = QuestionFileSchema.safeParse(data);
  if (!r.success) return { ok: false, error: "invalid-format" };
  if (r.data.questions.some((q) => questionProblem(q) === "prompt")) return { ok: false, error: "invalid-format" };
  return { ok: true, value: r.data.questions };
}

/** Thêm câu nhập vào cuối, bỏ câu trùng id. */
export function mergeQuestions(current: CustomQuestion[], incoming: CustomQuestion[]): CustomQuestion[] {
  const ids = new Set(current.map((q) => q.id));
  return [...current, ...incoming.filter((q) => !ids.has(q.id))];
}
