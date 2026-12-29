import type { CustomQuestion } from "../../../content/custom";
import type { Difficulty, Tier } from "../../../content/types";
import { mulberry32, shuffle } from "../../../lib/random";
import { worksheetProblems } from "../worksheet";
import { RULER_MAX_CM } from "../../../content/payloads";
import { RULER_THINGS, rulerPrompt } from "../../../content/ruler";
import { moneyText } from "../../../content/money";
import { chartDefaultStart, chartOk, chartPrompt, walletFor } from "../../../content/custom";
import { clockPrompt } from "../../../content/clock";
import { balanceItem } from "../../../subjects/math/balance";
import { chartFindItem, chartSkipItem } from "../../../subjects/math/chart";
import { shapeBuildItem } from "../../../subjects/math/shapebuild";
import { fractionShadeItem } from "../../../subjects/math/fractionshade";
import { pictureGraphItem } from "../../../subjects/math/graph";
import { areaGridItem } from "../../../subjects/math/areagrid";
import { calendarItem } from "../../../subjects/math/calendar";
import { shareItem } from "../../../subjects/math/share";
import { sizeOrderItem } from "../../../subjects/math/sizeorder";
import { codePathItem } from "../../../subjects/math/codepath";
import { tenFrameItem } from "../../../subjects/math/tenframe";
import { gridCopyItem } from "../../../subjects/math/gridcopy";
import { SPOT_THEME_IDS } from "../../../content/spot";
import type { AreaGridPayload, BalanceWeighPayload, CalendarReadPayload, CodePathPayload, TenFramePayload, GridCopyPayload, ShareEqualPayload, SizeOrderPayload, FractionShadePayload, HundredChartPayload, PictureGraphPayload, ShapeBuildPayload } from "../../../content/types";
import { areaOk, areaPrompt, buildOk, calendarOk, calendarPrompt, shareOk, sharePrompt, sizeOk, sizePrompt, spotOk, spotPrompt, codeOk, CODE_PROMPT, frameOk, type CustomFrame, copyOk, COPY_PROMPT, MIRROR_PROMPT, type CustomCopy, type CustomCode, type CustomSize, type CustomSpot, buildPrompt, GRAPH_PROMPT, graphOk } from "../../../content/custom";
import { fractionOk, fractionPrompt } from "../../../content/fraction";

/** Các mức đề Toán tự động, từ dễ tới khó (dải tuổi + độ khó của bộ sinh). */
export const MATH_LEVELS: readonly { key: string; tier: Tier; difficulty: Difficulty }[] = [
  { key: "l1", tier: "choi", difficulty: 1 },
  { key: "l2", tier: "choi", difficulty: 3 },
  { key: "l3", tier: "choi", difficulty: 5 },
  { key: "l4", tier: "tan", difficulty: 2 },
  { key: "l5", tier: "tan", difficulty: 4 },
];

/** Lựa chọn "Đọc thước" trong danh sách phép tính: sinh câu `ruler` (bé đọc thước trên máy, phiếu in vẽ thước). */
export const RULER_SKILL = "ruler";

/** Câu đọc thước khác nhau: mức 1 đặt vật ở vạch 0, mức 2 lẫn lộn, từ mức 3 dời vật khỏi vạch 0 (phải lấy cuối trừ đầu). */
function rulerQuestions(level: number, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const rng = mulberry32(seed ^ 0x7275);
  const out: Omit<CustomQuestion, "id">[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < count * 40; tries++) {
    const thing = RULER_THINGS[Math.floor(rng() * RULER_THINGS.length)]!;
    const moved = level >= 2 || (level === 1 && rng() < 0.5);
    const start = moved ? 1 + Math.floor(rng() * 5) : 0;
    const maxLength = Math.min(level >= 3 ? 12 : 10, RULER_MAX_CM - start);
    const length = 2 + Math.floor(rng() * (maxLength - 1));
    const key = `${thing.asset}:${start}:${length}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ kind: "ruler", prompt: rulerPrompt(thing.label), answers: [], ruler: { asset: thing.asset, start, length } });
  }
  return out;
}

/** Lựa chọn "Chỉnh đồng hồ": sinh câu `clock` (bé đặt kim trên máy, phiếu in có mặt đồng hồ trống để vẽ kim). */
export const CLOCK_SKILL = "clock";
export const MONEY_SKILL = "money";
/** Lựa chọn "Cân đĩa": câu `balance` từ bộ sinh của Toán (mức 1–3 theo kg, mức 4–5 theo g). */
export const BALANCE_SKILL = "balance";

function balanceQuestions(level: number, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const { tier, difficulty } = MATH_LEVELS[level] ?? MATH_LEVELS[0]!;
  const rng = mulberry32(seed ^ 0x6261);
  const out: Omit<CustomQuestion, "id">[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < count * 40; tries++) {
    const item = balanceItem("math.length", tier, difficulty, rng);
    const { object, unit, weights } = item.payload as BalanceWeighPayload;
    const key = `${object.asset}:${object.mass}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ kind: "balance", prompt: item.prompt, answers: [], image: object.asset, balance: { mass: object.mass, unit, weights: [...weights] } });
  }
  return out;
}

/** Lựa chọn "Bảng số": xen kẽ câu tìm chỗ của số và câu đếm thêm, từ bộ sinh của Toán theo mức. */
export const CHART_SKILL = "chart";

function chartQuestions(level: number, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const { tier, difficulty } = MATH_LEVELS[level] ?? MATH_LEVELS[0]!;
  const rng = mulberry32(seed ^ 0x6368);
  const out: Omit<CustomQuestion, "id">[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const find = out.length % 2 === 0;
    const item = find ? chartFindItem("math.compare", tier, difficulty, rng) : chartSkipItem("math.mul", tier, difficulty, rng);
    const p = item.payload as HundredChartPayload;
    // Đếm thêm: dời bảng tới một đoạn khác của 1–100 (bắt đầu ở bội đầu tiên) để đề không lặp.
    const from = p.skip && out.length > 1 ? 1 + 10 * Math.floor(rng() * (11 - p.rows)) : p.from;
    const chart = p.find ? { from: p.from, rows: p.rows, find: p.find.target } : { from, rows: p.rows, skip: { start: chartDefaultStart(from, p.skip!.step), step: p.skip!.step } };
    const key = JSON.stringify(chart);
    if (seen.has(key) || !chartOk(chart)) continue;
    seen.add(key);
    out.push({ kind: "chart", prompt: chartPrompt(chart), answers: [], chart });
  }
  return out;
}

/** Lựa chọn "Ghép hình": bức hình từ bộ sinh của Toán — mức càng cao càng nhiều mảnh và hình thừa. Không trùng bức hình. */
export const BUILD_SKILL = "build";

function buildQuestions(level: number, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  // Ghép hình là bài của Mầm/Chồi: các mức Tán dùng mức khó của Chồi.
  const difficulty = ([1, 3, 5, 4, 5] as const)[level] ?? 1;
  const rng = mulberry32(seed ^ 0x6275);
  const out: Omit<CustomQuestion, "id">[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const p = shapeBuildItem("math.shapes", "choi", difficulty, rng).payload as ShapeBuildPayload;
    const build = { picture: p.name, spares: p.extras?.length ?? 0 };
    if (seen.has(p.name) || !buildOk(build)) continue;
    seen.add(p.name);
    out.push({ kind: "build", prompt: buildPrompt(p.name), answers: [], build });
  }
  return out;
}

/** Lựa chọn "Tô phân số": từ bộ sinh của Toán Tán (mức 1 chủ yếu một phần mấy … mức 5 phân số bằng nhau). Không trùng câu. */
export const FRACTION_SKILL = "fraction";

function fractionQuestions(level: number, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const difficulty = (Math.min(Math.max(level, 0), 4) + 1) as Difficulty;
  const rng = mulberry32(seed ^ 0x6672);
  const out: Omit<CustomQuestion, "id">[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < count * 80; tries++) {
    // Mức 1 chỉ có 6 câu "một phần mấy": trộn thêm câu của mức 2 khi cần nhiều câu.
    const d = difficulty === 1 && out.length >= 3 && tries % 2 === 1 ? 2 : difficulty;
    const fraction = { ...(fractionShadeItem("math.fraction", d, rng).payload as FractionShadePayload) };
    const key = JSON.stringify(fraction);
    if (seen.has(key) || !fractionOk(fraction)) continue;
    seen.add(key);
    out.push({ kind: "fraction", prompt: fractionPrompt(fraction), answers: [], fraction });
  }
  return out;
}

/** Lựa chọn "Biểu đồ tranh": từ bộ sinh của Toán (mức 1: 2 hàng tới 4 … mức 5: tới 4 hàng, tới 8). Không trùng câu. */
export const GRAPH_SKILL = "graph";

function graphQuestions(level: number, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const difficulty = (Math.min(Math.max(level, 0), 4) + 1) as Difficulty;
  const rng = mulberry32(seed ^ 0x6772);
  const out: Omit<CustomQuestion, "id">[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const { rows } = pictureGraphItem("math.compare", difficulty, rng).payload as PictureGraphPayload;
    const graph = { rows: rows.map((r) => ({ name: r.name, count: r.count, image: r.asset })) };
    const key = JSON.stringify(graph);
    if (seen.has(key) || !graphOk(graph)) continue;
    seen.add(key);
    out.push({ kind: "graph", prompt: GRAPH_PROMPT, answers: [], graph });
  }
  return out;
}

/** Lựa chọn "Lưới diện tích": từ bộ sinh của Toán Tán (mức 1–2 chỉ diện tích, từ mức 3 kèm chu vi). Không trùng câu. */
export const AREA_SKILL = "area";

function areaQuestions(level: number, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const difficulty = (Math.min(Math.max(level, 0), 4) + 1) as Difficulty;
  const rng = mulberry32(seed ^ 0x6172);
  const out: Omit<CustomQuestion, "id">[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const area = { ...(areaGridItem("math.area", difficulty, rng).payload as AreaGridPayload) };
    const key = JSON.stringify(area);
    if (seen.has(key) || !areaOk(area)) continue;
    seen.add(key);
    out.push({ kind: "area", prompt: areaPrompt(area), answers: [], area });
  }
  return out;
}

/** Lựa chọn "Xem lịch": từ bộ sinh của Toán (mức 1–2 như Chồi; từ mức 3 như Tán, có "đầu tiên/cuối cùng"). Không trùng câu. */
export const CALENDAR_SKILL = "calendar";

function calendarQuestions(level: number, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const difficulty = (Math.min(Math.max(level, 0), 4) + 1) as Difficulty;
  const tier = difficulty >= 3 ? "tan" : "choi";
  const rng = mulberry32(seed ^ 0x63616c);
  const out: Omit<CustomQuestion, "id">[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const calendar = structuredClone(calendarItem("math.time", tier, difficulty, rng).payload as CalendarReadPayload);
    const key = JSON.stringify(calendar);
    if (seen.has(key) || !calendarOk(calendar)) continue;
    seen.add(key);
    out.push({ kind: "calendar", prompt: calendarPrompt(calendar), answers: [], calendar });
  }
  return out;
}

/** Lựa chọn "Chia đều": từ bộ sinh của Toán (mức 1–2 như Chồi; từ mức 3 như Tán, có câu còn dư). Không trùng câu; giữ hình đồ vật. */
export const SHARE_SKILL = "share";

function shareQuestions(level: number, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const difficulty = (Math.min(Math.max(level, 0), 4) + 1) as Difficulty;
  const tier = difficulty >= 3 ? "tan" : "choi";
  const rng = mulberry32(seed ^ 0x736861);
  const out: Omit<CustomQuestion, "id">[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const p = shareItem("math.div", tier, difficulty, rng).payload as ShareEqualPayload;
    const share = { total: p.total, groups: p.groups, name: p.thing.name };
    const key = JSON.stringify(share);
    if (seen.has(key) || !shareOk(share)) continue;
    seen.add(key);
    out.push({ kind: "share", prompt: sharePrompt(share), answers: [], image: p.thing.asset, share });
  }
  return out;
}

/** Lựa chọn "Tìm điểm khác": lưới và số chỗ khác tăng theo mức (2×2 một chỗ → 4×3 bốn chỗ); chủ đề hình xoay vòng; mỗi câu một tranh. */
export const SPOT_SKILL = "spot";
const SPOT_LEVELS = [
  [2, 2, 1],
  [3, 2, 2],
  [3, 3, 2],
  [3, 3, 3],
  [4, 3, 4],
] as const;

function spotQuestions(level: number, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const [cols, rows, diffs] = SPOT_LEVELS[Math.min(Math.max(level, 0), 4)]!;
  const rng = mulberry32(seed ^ 0x73706f);
  const themes = shuffle(rng, SPOT_THEME_IDS);
  const seeds = new Set<number>();
  while (seeds.size < count) seeds.add(Math.floor(rng() * 100000));
  return [...seeds]
    .map((s, i): Omit<CustomQuestion, "id"> => {
      const spot: CustomSpot = { cols, rows, diffs, theme: themes[i % themes.length]!, seed: s };
      return { kind: "spot", prompt: spotPrompt(diffs), answers: [], spot };
    })
    .filter((q) => spotOk(q.spot));
}

/** Lựa chọn "Lập trình đường đi": từ bộ sinh của Toán (mức 1–2 như Chồi; từ mức 3 như Tán: bản đồ lớn hơn, nhiều đá). Không trùng bản đồ. */
export const CODE_SKILL = "code";

function codeQuestions(level: number, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const difficulty = (Math.min(Math.max(level, 0), 4) + 1) as Difficulty;
  const rng = mulberry32(seed ^ 0x636f64);
  const out: Omit<CustomQuestion, "id">[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const p = codePathItem("math.patterns", "choi", difficulty, rng).payload as CodePathPayload;
    const code: CustomCode = { cols: p.cols, rows: p.rows, start: p.start, goal: p.goal, walls: p.walls };
    const key = JSON.stringify(code);
    if (seen.has(key) || !codeOk(code)) continue;
    seen.add(key);
    out.push({ kind: "code", prompt: CODE_PROMPT, answers: [], code });
  }
  return out;
}

/** Lựa chọn "Vẽ theo mẫu": mức 1–2 chép lưới 3×3, mức 3 lưới 4×4, mức 4–5 vẽ nửa đối xứng. Không trùng hình. */
export const COPY_SKILL = "copy";
const COPY_LEVELS: [Tier, Difficulty[]][] = [["mam", [1, 2]], ["mam", [3, 4, 5]], ["choi", [1, 2, 3, 4, 5]], ["tan", [1, 2, 3]], ["tan", [4, 5]]];

function copyQuestions(level: number, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const [tier, levels] = COPY_LEVELS[Math.min(Math.max(level, 0), 4)]!;
  const rng = mulberry32(seed ^ 0x636f7079);
  const out: Omit<CustomQuestion, "id">[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const p = gridCopyItem(tier === "tan" ? "math.geometry" : "math.shapes", tier, levels[tries % levels.length]!, rng).payload as GridCopyPayload;
    const copy: CustomCopy = { cols: p.cols, rows: p.rows, cells: p.cells.map(([r, c]) => [r, c] as [number, number]), ...(p.mirror ? { mirror: true as const } : {}) };
    const key = JSON.stringify(copy);
    if (seen.has(key) || !copyOk(copy)) continue;
    seen.add(key);
    out.push({ kind: "copy", prompt: copy.mirror ? MIRROR_PROMPT : COPY_PROMPT, answers: [], copy });
  }
  return out;
}

/** Lựa chọn "Khung mười": mức 1 đặt n hình, mức 2 có a thêm b, mức 3 thêm cho đủ 10, mức 4–5 cộng qua 10 trên hai khung. Không trùng câu. */
export const FRAME_SKILL = "frame";
const FRAME_LEVELS: [Tier, Difficulty[]][] = [["mam", [1, 2]], ["mam", [3, 4, 5]], ["choi", [1, 2]], ["choi", [3]], ["choi", [4, 5]]];

function frameQuestions(level: number, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const [tier, levels] = FRAME_LEVELS[Math.min(Math.max(level, 0), 4)]!;
  const rng = mulberry32(seed ^ 0x6672616d);
  const out: Omit<CustomQuestion, "id">[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const item = tenFrameItem("math.add", tier, levels[tries % levels.length]!, rng);
    const p = item.payload as TenFramePayload;
    const frame: CustomFrame = { given: p.given, target: p.target };
    const key = `${frame.given}/${frame.target}`;
    if (seen.has(key) || !frameOk(frame)) continue;
    seen.add(key);
    out.push({ kind: "frame", prompt: item.prompt, answers: [], ...(p.asset ? { image: p.asset } : {}), frame });
  }
  return out;
}

/** Lựa chọn "Xếp lớn nhỏ": từ bộ sinh của Toán Mầm (mức 1: ba vật từ nhỏ đến lớn; sau đó thêm chiều ngược, tháp khối, tới 5 vật). Không trùng câu. */
export const SIZE_SKILL = "size";

function sizeQuestions(level: number, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const difficulty = (Math.min(Math.max(level, 0), 4) + 1) as Difficulty;
  const rng = mulberry32(seed ^ 0x73697a);
  const out: Omit<CustomQuestion, "id">[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const p = sizeOrderItem("math.length", difficulty, rng).payload as SizeOrderPayload;
    const tower = p.style === "tower";
    const size: CustomSize = { count: p.sizes.length, order: p.order, ...(tower ? { tower: true } : { name: p.name }) };
    const key = JSON.stringify(size);
    if (seen.has(key) || !sizeOk(size)) continue;
    seen.add(key);
    out.push({ kind: "size", prompt: sizePrompt(size), answers: [], ...(tower ? {} : { image: p.asset }), size });
  }
  if (out.length < count) {
    // Mức 1 chỉ có 6 vật × một chiều: lặp lại khi cần nhiều câu hơn.
    for (let i = 0; out.length < count && out.length > 0; i++) out.push(structuredClone(out[i]!));
  }
  return out;
}

const GOODS = [
  { asset: "candy", name: "gói kẹo" },
  { asset: "bread", name: "ổ bánh mì" },
  { asset: "milk", name: "hộp sữa" },
  { asset: "ice-cream", name: "que kem" },
  { asset: "pencil", name: "bút chì" },
  { asset: "book", name: "quyển vở" },
  { asset: "ball", name: "quả bóng" },
  { asset: "apple", name: "quả táo" },
];

/** Trả tiền theo mức: giá tới 10 nghìn → 20 → 50 → 100 → 200 nghìn (bội 1.000; mức cao có lẻ 500). Không trùng giá. */
function moneyQuestions(level: number, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const rng = mulberry32(seed ^ 0x6d6f);
  const top = [10, 20, 50, 100, 200][level] ?? 10;
  const unit = level >= 3 ? 500 : 1000;
  const out: Omit<CustomQuestion, "id">[] = [];
  const seen = new Set<number>();
  for (let tries = 0; out.length < count && tries < count * 40; tries++) {
    const price = (2 + Math.floor(rng() * ((top * 1000) / unit - 1))) * unit;
    if (seen.has(price) || price > top * 1000) continue;
    seen.add(price);
    const g = GOODS[Math.floor(rng() * GOODS.length)]!;
    out.push({ kind: "money", prompt: `Mua ${g.name} giá ${moneyText(price)}. Chạm vào tờ tiền để trả đúng nhé!`, answers: [], image: g.asset, money: { price, notes: walletFor(price) } });
  }
  return out;
}

/** Theo mức: giờ đúng → giờ rưỡi (chỉ kim ngắn) → giờ rưỡi hai kim → bội 15 phút → bội 5 phút. Không trùng giờ. */
function clockQuestions(level: number, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const rng = mulberry32(seed ^ 0x636c);
  const step = [60, 30, 30, 15, 5][level] ?? 30;
  const both = level >= 2;
  const out: Omit<CustomQuestion, "id">[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < count * 40; tries++) {
    const hour = 1 + Math.floor(rng() * 12);
    const minute = Math.floor(rng() * (60 / step)) * step;
    const key = `${hour}:${minute}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ kind: "clock", prompt: clockPrompt({ hour, minute }), answers: [], clock: both ? { hour, minute, both } : { hour, minute } });
  }
  return out;
}

export type MathRequest = { skillId: string; level: number; count: number; kind: "number" | "choice"; seed: number };

/** Ba đáp án sai gần đúng (lệch 1, 2, 10, hoặc nhầm phép) — không âm, không trùng. */
function nearMisses(answer: number, rng: () => number): number[] {
  const cands = shuffle(rng, [answer + 1, answer - 1, answer + 2, answer - 2, answer + 10, answer - 10, answer + 3]);
  const out: number[] = [];
  for (const c of cands) if (c >= 0 && c <= 9999 && c !== answer && !out.includes(c)) out.push(c);
  return out.slice(0, 3);
}

/** Đề Toán tự động thành câu hỏi của bộ đề (Điền số hoặc Trắc nghiệm). Không có id — nơi gọi gắn id và bộ đề. */
export function mathQuestions({ skillId, level, count, kind, seed }: MathRequest): Omit<CustomQuestion, "id">[] {
  if (skillId === RULER_SKILL) return rulerQuestions(level, count, seed);
  if (skillId === CLOCK_SKILL) return clockQuestions(level, count, seed);
  if (skillId === MONEY_SKILL) return moneyQuestions(level, count, seed);
  if (skillId === BALANCE_SKILL) return balanceQuestions(level, count, seed);
  if (skillId === CHART_SKILL) return chartQuestions(level, count, seed);
  if (skillId === BUILD_SKILL) return buildQuestions(level, count, seed);
  if (skillId === FRACTION_SKILL) return fractionQuestions(level, count, seed);
  if (skillId === GRAPH_SKILL) return graphQuestions(level, count, seed);
  if (skillId === AREA_SKILL) return areaQuestions(level, count, seed);
  if (skillId === CALENDAR_SKILL) return calendarQuestions(level, count, seed);
  if (skillId === SHARE_SKILL) return shareQuestions(level, count, seed);
  if (skillId === SPOT_SKILL) return spotQuestions(level, count, seed);
  if (skillId === CODE_SKILL) return codeQuestions(level, count, seed);
  if (skillId === FRAME_SKILL) return frameQuestions(level, count, seed);
  if (skillId === COPY_SKILL) return copyQuestions(level, count, seed);
  if (skillId === SIZE_SKILL) return sizeQuestions(level, count, seed);
  const { tier, difficulty } = MATH_LEVELS[level] ?? MATH_LEVELS[0]!;
  const rng = mulberry32(seed ^ 0x6d61);
  // Phiếu in dồn câu thước xuống cuối — đề trên máy thì trộn lại để câu thước nằm xen giữa.
  const problems = worksheetProblems(skillId, tier, difficulty, seed, count * 2).filter((p) => p.answer >= 0 && p.answer <= 9999);
  return shuffle(mulberry32(seed ^ 0x7368), problems)
    .slice(0, count)
    .map((p): Omit<CustomQuestion, "id"> => {
      if (p.clock) return { kind: "clock", prompt: clockPrompt(p.clock), answers: [], clock: { hour: p.clock.hour, minute: p.clock.minute } };
      if (p.ruler) return { kind: "ruler", prompt: rulerPrompt(p.ruler.label), answers: [], ruler: { asset: p.ruler.asset, start: p.ruler.start, length: p.ruler.length } };
      const prompt = p.sequence
        ? `Số tiếp theo của dãy ${p.question.replace(/,\s*$/, "")} là số nào?`
        : `${p.question} = ?`.replace(/\s*=\s*=\s*\?$/, " = ?") + (p.unit ? ` ${p.unit}` : "");
      if (kind === "number") return { kind: "number" as const, prompt, answers: [String(p.answer)] };
      return { kind: "choice" as const, prompt, answers: [p.answer, ...nearMisses(p.answer, rng)].map(String) };
    });
}
