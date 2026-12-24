/**
 * Phiếu luyện tập in được: phép tính viết (không lời văn, không trò chơi) theo kỹ năng + độ khó của bé.
 * Thuần — test ở worksheet.test.ts.
 */
import type { Difficulty, NumberInputPayload, RulerReadPayload, Skill, Tier } from "../../content/types";
import type { ProfileProgress } from "../../platform/storage/model";
import { generateMath } from "../../subjects/math/generator";

/**
 * `unit`: đơn vị in sau ô trống (đo lường: "3 m = ___ cm").
 * `ruler`: vẽ thước với vật nằm trên đó — bé đọc rồi viết độ dài ("Bút chì dài ___ cm").
 */
export type WorksheetProblem = { question: string; answer: number; unit?: string; ruler?: Pick<RulerReadPayload, "asset" | "label" | "start" | "length"> };
/** Phiếu đo lường có tối đa chừng này câu thước (mỗi câu chiếm cả hàng). */
export const MAX_RULER_LINES = 3;
export const WORKSHEET_SKILLS = ["math.add", "math.sub", "math.mul", "math.div", "math.length", "math.area"] as const;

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

export function worksheetProblems(skillId: string, tier: Tier, difficulty: Difficulty, seed: number, count = 12): WorksheetProblem[] {
  const out: WorksheetProblem[] = [];
  const seen = new Set<string>();
  // Mầm làm bằng hình, không viết phép tính: phiếu dùng mức dễ nhất của Chồi.
  const writtenTier: Tier = tier === "mam" ? "choi" : tier;
  for (let i = 0; i < count * 40 && out.length < count; i++) {
    // count 2: bộ sinh chỉ đổi sang "lật thẻ" khi xin đúng 1 câu.
    const [item] = generateMath({ skillId, tier: writtenTier, difficulty: tier === "mam" ? 1 : difficulty, count: 2, seed: seed * 7919 + i });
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
  // Câu thước (chiếm cả hàng) để cuối phiếu, phép tính viết liền nhau ở trên.
  return [...out.filter((p) => !p.ruler), ...out.filter((p) => p.ruler)];
}

/** Dòng lời văn dài (chu vi, diện tích) chiếm cả hàng trên phiếu thay vì nửa hàng. */
export const wideLine = (question: string) => question.length > 24;

/** Kỹ năng Toán viết được cho dải tuổi; mặc định là kỹ năng đã học mà thành thạo thấp nhất. */
export function worksheetSkills(mathSkills: readonly Skill[], tier: Tier, progress: ProfileProgress): { skills: Skill[]; preferred: Skill | null } {
  // Mầm học đo lường bằng so sánh hình (to/nhỏ…), chưa có đơn vị để viết.
  const skills = mathSkills.filter((k) => (WORKSHEET_SKILLS as readonly string[]).includes(k.id) && k.tiers.includes(tier) && !(tier === "mam" && k.id === "math.length"));
  const started = skills.filter((k) => progress.skills[k.id]).sort((a, b) => progress.skills[a.id]!.mastery - progress.skills[b.id]!.mastery);
  return { skills, preferred: started[0] ?? skills[0] ?? null };
}
