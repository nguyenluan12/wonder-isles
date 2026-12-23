import type { CustomQuestion } from "../../../content/custom";
import type { Difficulty, Tier } from "../../../content/types";
import { mulberry32, shuffle } from "../../../lib/random";
import { worksheetProblems } from "../worksheet";

/** Các mức đề Toán tự động, từ dễ tới khó (dải tuổi + độ khó của bộ sinh). */
export const MATH_LEVELS: readonly { key: string; tier: Tier; difficulty: Difficulty }[] = [
  { key: "l1", tier: "choi", difficulty: 1 },
  { key: "l2", tier: "choi", difficulty: 3 },
  { key: "l3", tier: "choi", difficulty: 5 },
  { key: "l4", tier: "tan", difficulty: 2 },
  { key: "l5", tier: "tan", difficulty: 4 },
];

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
  const { tier, difficulty } = MATH_LEVELS[level] ?? MATH_LEVELS[0]!;
  const rng = mulberry32(seed ^ 0x6d61);
  return worksheetProblems(skillId, tier, difficulty, seed, count * 2)
    .filter((p) => p.answer >= 0 && p.answer <= 9999)
    .slice(0, count)
    .map((p) => {
      const prompt = `${p.question} = ?`.replace(/\s*=\s*=\s*\?$/, " = ?") + (p.unit ? ` ${p.unit}` : "");
      if (kind === "number") return { kind: "number" as const, prompt, answers: [String(p.answer)] };
      return { kind: "choice" as const, prompt, answers: [p.answer, ...nearMisses(p.answer, rng)].map(String) };
    });
}
