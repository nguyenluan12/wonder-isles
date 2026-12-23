/**
 * Phiếu luyện tập in được: phép tính viết (không lời văn, không trò chơi) theo kỹ năng + độ khó của bé.
 * Thuần — test ở worksheet.test.ts.
 */
import type { Difficulty, NumberInputPayload, Skill, Tier } from "../../content/types";
import type { ProfileProgress } from "../../platform/storage/model";
import { generateMath } from "../../subjects/math/generator";

/** `unit`: đơn vị in sau ô trống (đo lường: "3 m = ___ cm"). */
export type WorksheetProblem = { question: string; answer: number; unit?: string };
export const WORKSHEET_SKILLS = ["math.add", "math.sub", "math.mul", "math.div", "math.length"] as const;

export function worksheetProblems(skillId: string, tier: Tier, difficulty: Difficulty, seed: number, count = 12): WorksheetProblem[] {
  const out: WorksheetProblem[] = [];
  const seen = new Set<string>();
  // Mầm làm bằng hình, không viết phép tính: phiếu dùng mức dễ nhất của Chồi.
  const writtenTier: Tier = tier === "mam" ? "choi" : tier;
  for (let i = 0; i < count * 40 && out.length < count; i++) {
    // count 2: bộ sinh chỉ đổi sang "lật thẻ" khi xin đúng 1 câu.
    const [item] = generateMath({ skillId, tier: writtenTier, difficulty: tier === "mam" ? 1 : difficulty, count: 2, seed: seed * 7919 + i });
    if (!item || item.minigame !== "number-input") continue;
    const p = item.payload as NumberInputPayload;
    if (!p.expression) continue;
    // "7 + 5 = ?" → "7 + 5 =" · "3 m = ? cm" → "3 m =" + đơn vị "cm".
    const mark = p.expression.indexOf("?");
    if (mark < 0) continue;
    const question = p.expression.slice(0, mark).trim();
    const unit = p.expression.slice(mark + 1).trim();
    if (seen.has(question)) continue;
    seen.add(question);
    out.push({ question, answer: p.answer, ...(unit ? { unit } : {}) });
  }
  return out;
}

/** Kỹ năng Toán viết được cho dải tuổi; mặc định là kỹ năng đã học mà thành thạo thấp nhất. */
export function worksheetSkills(mathSkills: readonly Skill[], tier: Tier, progress: ProfileProgress): { skills: Skill[]; preferred: Skill | null } {
  // Mầm học đo lường bằng so sánh hình (to/nhỏ…), chưa có đơn vị để viết.
  const skills = mathSkills.filter((k) => (WORKSHEET_SKILLS as readonly string[]).includes(k.id) && k.tiers.includes(tier) && !(tier === "mam" && k.id === "math.length"));
  const started = skills.filter((k) => progress.skills[k.id]).sort((a, b) => progress.skills[a.id]!.mastery - progress.skills[b.id]!.mastery);
  return { skills, preferred: started[0] ?? skills[0] ?? null };
}
