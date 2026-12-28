/**
 * Phiếu luyện tập in được: phép tính viết (không lời văn, không trò chơi) theo kỹ năng + độ khó của bé.
 * Thuần — test ở worksheet.test.ts.
 */
import type { ClockSetPayload, Difficulty, MultipleChoicePayload, NumberInputPayload, PatternNextPayload, RulerReadPayload, Skill, Tier } from "../../content/types";
import { clockText } from "../../content/clock";
import { payWith, sheetNotes } from "../../content/money";
import type { MoneyPayPayload } from "../../content/types";
import type { ProfileProgress } from "../../platform/storage/model";
import { generateMath } from "../../subjects/math/generator";
import { mulberry32, randInt } from "../../lib/random";
import { PATTERN_SKILL } from "../../subjects/math/patterns";
import { numberLineItem } from "../../subjects/math/numberline";
import type { NumberLinePayload } from "../../content/types";

/**
 * `unit`: đơn vị in sau ô trống (đo lường: "3 m = ___ cm").
 * `ruler`: vẽ thước với vật nằm trên đó — bé đọc rồi viết độ dài ("Bút chì dài ___ cm").
 * `sequence`: dãy số có quy luật, bé viết số tiếp theo ("3, 6, 12, 24, ___").
 * `pictures`: phiếu của Mầm — vẽ các nhóm hình (`groups`), `crossed` hình cuối bị gạch (bớt đi); bé đếm rồi viết số.
 * `money`: vẽ tờ tiền — `pay`: các tờ trong ví (mỗi loại 2 tờ), bé khoanh tờ để trả đúng `answer` đồng; không thì bé cộng các tờ và viết tổng.
 * `line`: tia số có ô trống dưới vạch `target` — bé viết số vào ô.
 * `clock`: vẽ mặt đồng hồ — `draw`: mặt trống, bé vẽ kim theo giờ ghi sẵn; không thì có kim, bé viết giờ. Đáp án là chữ (`answerText`).
 */
export type WorksheetProblem = {
  question: string;
  answer: number;
  unit?: string;
  ruler?: Pick<RulerReadPayload, "asset" | "label" | "start" | "length">;
  sequence?: true;
  clock?: { hour: number; minute: number; draw: boolean };
  money?: { notes: number[]; pay: boolean };
  pictures?: { asset: string; groups: number[]; crossed?: number };
  line?: NumberLinePayload;
  /** Đáp án dạng chữ (vd. "3 giờ 30 phút") — in thay cho `answer` trong phần đáp án. */
  answerText?: string;
};
/** Phiếu tiền có tối đa chừng này câu vẽ tờ tiền. */
export const MAX_MONEY_LINES = 4;
/** Phiếu xem giờ có tối đa chừng này đồng hồ. */
export const MAX_CLOCK_LINES = 6;
/** Phiếu đo lường có tối đa chừng này câu thước (mỗi câu chiếm cả hàng). */
export const MAX_RULER_LINES = 3;
export const WORKSHEET_SKILLS = ["math.add", "math.sub", "math.mul", "math.div", "math.length", "math.area", "math.patterns", "math.time", "math.money", "math.compare"] as const;
/** Phiếu tia số có chừng này dòng (mỗi tia chiếm cả hàng). */
export const LINE_SHEET_LINES = 6;

/**
 * Câu chu vi/diện tích là lời văn (không có `expression`): chuyển thành một dòng viết.
 * "Hình vuông cạnh 5 cm. Chu vi là bao nhiêu xăng-ti-mét?" → "Chu vi hình vuông cạnh 5 cm =" ___ cm.
 */
function areaLine(prompt: string): { question: string; unit: string } | null {
  const m = /^(Hình vuông cạnh \d+ cm|Hình chữ nhật dài \d+ cm, rộng \d+ cm)\. (Chu vi|Diện tích) là bao nhiêu/.exec(prompt);
  if (m) return { question: `${m[2]} ${m[1]![0]!.toLowerCase()}${m[1]!.slice(1)} =`, unit: m[2] === "Chu vi" ? "cm" : "cm²" };
  const side = /^Hình vuông có chu vi (\d+) cm\. Cạnh dài/.exec(prompt);
  return side ? { question: `Cạnh hình vuông có chu vi ${side[1]} cm =`, unit: "cm" } : null;
}

const dots = (n: number) => n.toLocaleString("de-DE");

/**
 * Câu tiền (Toán sinh, đọc từ id `math.money:<dải>:<loại>:…`) thành một dòng viết:
 * mua hai món → "5.000 + 3.000 =" · trả lại → "10.000 − 7.000 =" · mua nhiều → "4.000 × 3 =" (đơn vị "đồng"),
 * đếm tờ tiền → vẽ các tờ + "Có tất cả ___ đồng", trả tiền → vẽ ví + "Khoanh tiền để trả 7.000 đồng". Đổi tiền: bỏ qua.
 */
function moneyLine(id: string, pay: MoneyPayPayload | null): WorksheetProblem | null {
  const [kind, ...rest] = id.split(":").slice(2);
  const nums = rest.map(Number);
  const written = (question: string, answer: number): WorksheetProblem => ({ question, answer, answerText: dots(answer), unit: "đồng" });
  if (pay) {
    const plan = payWith(pay.price, pay.notes);
    if (!plan) return null;
    return { question: `Khoanh tiền để trả ${dots(pay.price)} đồng`, answer: pay.price, answerText: plan.map(dots).join(" + "), money: { notes: sheetNotes(pay.price, pay.notes), pay: true } };
  }
  if (kind === "notes") {
    const notes = rest[0]!.split(",").map(Number);
    const total = notes.reduce((a, b) => a + b, 0);
    return { question: "Có tất cả", answer: total, answerText: dots(total), unit: "đồng", money: { notes, pay: false } };
  }
  if (kind === "buy") return written(`${dots(nums[1]!)} + ${dots(nums[3]!)} =`, nums[1]! + nums[3]!);
  if (kind === "change") return written(`${dots(nums[2]!)} − ${dots(nums[1]!)} =`, nums[2]! - nums[1]!);
  if (kind === "many") return written(`${dots(nums[2]!)} × ${nums[1]} =`, nums[1]! * nums[2]!);
  return null;
}

/** Mầm cộng/trừ bằng hình: 8 câu, tổng trong 5 (mức 1), 7 (mức 2), 10 (từ mức 3). */
const MAM_SHEET_LINES = 8;
const MAM_THINGS = ["apple", "fish", "star", "duck", "ball", "orange", "bee", "chicken"];
function pictureProblems(skillId: string, difficulty: Difficulty, seed: number): WorksheetProblem[] {
  const rng = mulberry32(seed ^ 0x6d616d);
  const max = difficulty === 1 ? 5 : difficulty === 2 ? 7 : 10;
  const out: WorksheetProblem[] = [];
  for (let i = 0; i < 200 && out.length < MAM_SHEET_LINES; i++) {
    const asset = MAM_THINGS[i % MAM_THINGS.length]!;
    if (skillId === "math.add") {
      const a = randInt(rng, 1, max - 1);
      const b = randInt(rng, 1, max - a);
      const question = `${a} + ${b} =`;
      if (out.some((p) => p.question === question)) continue;
      out.push({ question, answer: a + b, pictures: { asset, groups: [a, b] } });
    } else {
      const a = randInt(rng, 2, max);
      const b = randInt(rng, 1, a - 1);
      const question = `${a} − ${b} =`;
      if (out.some((p) => p.question === question)) continue;
      out.push({ question, answer: a - b, pictures: { asset, groups: [a], crossed: b } });
    }
  }
  return out;
}

/** Tia số: 6 dòng khác nhau, mỗi dòng một vạch không ghi số để bé viết số vào ô bên dưới. */
function lineProblems(tier: Tier, difficulty: Difficulty, seed: number): WorksheetProblem[] {
  const rng = mulberry32(seed ^ 0x6c696e65);
  const out: WorksheetProblem[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < 300 && out.length < LINE_SHEET_LINES; i++) {
    const line = numberLineItem("math.compare", tier, difficulty, rng).payload as NumberLinePayload;
    const key = JSON.stringify(line);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ question: `Tia số từ ${line.min} đến ${line.max}`, answer: line.target, line });
  }
  return out;
}

export function worksheetProblems(skillId: string, tier: Tier, difficulty: Difficulty, seed: number, count = 12): WorksheetProblem[] {
  if (tier === "mam" && (skillId === "math.add" || skillId === "math.sub")) return pictureProblems(skillId, difficulty, seed);
  if (skillId === "math.compare") return lineProblems(tier === "mam" ? "choi" : tier, difficulty, seed);
  const out: WorksheetProblem[] = [];
  const seen = new Set<string>();
  // Mầm làm bằng hình, không viết phép tính: phiếu dùng mức dễ nhất của Chồi.
  const writtenTier: Tier = tier === "mam" ? "choi" : tier;
  // Quy luật ở Chồi mức 1–2 là dãy hình (không viết được): phiếu dùng dãy số từ mức 3.
  const writtenDifficulty = (skillId === PATTERN_SKILL && writtenTier === "choi" ? Math.max(3, tier === "mam" ? 1 : difficulty) : tier === "mam" ? 1 : difficulty) as Difficulty;
  for (let i = 0; i < count * 40 && out.length < count; i++) {
    // count 2: bộ sinh chỉ đổi sang "lật thẻ" khi xin đúng 1 câu.
    const [item] = generateMath({ skillId, tier: writtenTier, difficulty: writtenDifficulty, count: 2, seed: seed * 7919 + i });
    if (item?.minigame === "pattern-next") {
      // Chỉ dãy số có ô trống ở cuối: "3, 6, 12, 24, ___".
      const p = item.payload as PatternNextPayload;
      const gap = p.cells.indexOf(null);
      const answer = Number(p.choices.find((c) => c.id === p.answerId)?.text);
      if (gap !== p.cells.length - 1 || p.cells.some((c) => c && c.text === undefined) || !Number.isInteger(answer)) continue;
      const question = p.cells.slice(0, gap).map((c) => `${c!.text}, `).join("");
      if (seen.has(question)) continue;
      seen.add(question);
      out.push({ question, answer, sequence: true });
      continue;
    }
    if (item?.minigame === "clock-set" || (item?.minigame === "multiple-choice" && item.skillId === "math.time")) {
      // Chỉnh đồng hồ → vẽ kim; "Đồng hồ chỉ mấy giờ?" (có hình đồng hồ) → đọc rồi viết giờ. Câu khác (thứ trong tuần, sau mấy giờ) bỏ qua.
      const read = item.minigame === "multiple-choice" ? /^clock-(\d+)(-30)?$/.exec((item.payload as MultipleChoicePayload).visuals?.[0]?.asset ?? "") : null;
      const time = item.minigame === "clock-set" ? (item.payload as ClockSetPayload) : read ? { hour: Number(read[1]), minute: read[2] ? 30 : 0 } : null;
      if (!time || out.filter((x) => x.clock).length >= MAX_CLOCK_LINES) continue;
      const draw = item.minigame === "clock-set";
      const key = `clock:${draw}:${time.hour}:${time.minute}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const answerText = clockText(time);
      out.push({ question: draw ? `Vẽ kim: ${answerText}` : "Đồng hồ chỉ", answer: time.hour * 60 + time.minute, answerText, clock: { hour: time.hour, minute: time.minute, draw } });
      continue;
    }
    if (item?.skillId === "math.money") {
      const line = moneyLine(item.id, item.minigame === "money-pay" ? (item.payload as MoneyPayPayload) : null);
      if (!line || seen.has(line.question + (line.money?.notes.join(",") ?? ""))) continue;
      if (line.money && out.filter((x) => x.money).length >= MAX_MONEY_LINES) continue;
      seen.add(line.question + (line.money?.notes.join(",") ?? ""));
      out.push(line);
      continue;
    }
    if (item?.minigame === "ruler-read") {
      const { asset, label, start, length } = item.payload as RulerReadPayload;
      const question = `${label[0]!.toUpperCase()}${label.slice(1)} dài`;
      if (out.filter((x) => x.ruler).length < MAX_RULER_LINES && !seen.has(question)) {
        seen.add(question);
        out.push({ question, answer: length, unit: "cm", ruler: { asset, label, start, length } });
      }
      continue;
    }
    if (!item || item.minigame !== "number-input") continue;
    const p = item.payload as NumberInputPayload;
    if (!p.expression) {
      const line = areaLine(item.prompt);
      if (line && !seen.has(line.question)) {
        seen.add(line.question);
        out.push({ question: line.question, answer: p.answer, unit: line.unit });
      }
      continue;
    }
    // "7 + 5 = ?" → "7 + 5 =" · "3 m = ? cm" → "3 m =" + đơn vị "cm".
    const mark = p.expression.indexOf("?");
    if (mark < 0) continue;
    const question = p.expression.slice(0, mark).trim();
    const unit = p.expression.slice(mark + 1).trim();
    if (seen.has(question)) continue;
    seen.add(question);
    out.push({ question, answer: p.answer, ...(unit ? { unit } : {}) });
  }
  // Câu thước, đồng hồ (có hình) để cuối phiếu, phép tính viết liền nhau ở trên.
  return [...out.filter((p) => !p.ruler && !p.clock && !p.money), ...out.filter((p) => p.clock || p.money), ...out.filter((p) => p.ruler)];
}

/** Dòng dài (lời văn chu vi/diện tích, tiền có "đồng") chiếm cả hàng trên phiếu thay vì nửa hàng. Truyền cả đơn vị. */
export const wideLine = (question: string) => question.length > 18;

/** Kỹ năng Toán viết được cho dải tuổi; mặc định là kỹ năng đã học mà thành thạo thấp nhất. */
export function worksheetSkills(mathSkills: readonly Skill[], tier: Tier, progress: ProfileProgress): { skills: Skill[]; preferred: Skill | null } {
  // Mầm học đo lường bằng so sánh hình (to/nhỏ…), quy luật bằng dãy hình — chưa viết được.
  const skills = mathSkills.filter((k) => (WORKSHEET_SKILLS as readonly string[]).includes(k.id) && k.tiers.includes(tier) && !(tier === "mam" && (k.id === "math.length" || k.id === PATTERN_SKILL || k.id === "math.compare")));
  const started = skills.filter((k) => progress.skills[k.id]).sort((a, b) => progress.skills[a.id]!.mastery - progress.skills[b.id]!.mastery);
  return { skills, preferred: started[0] ?? skills[0] ?? null };
}
