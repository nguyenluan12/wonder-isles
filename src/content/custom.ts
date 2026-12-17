import { z } from "zod";
import { hashString, mulberry32, shuffle } from "../lib/random";
import { TIERS, type Item, type MultipleChoicePayload, type SubjectModule } from "./types";

/** Câu hỏi phụ huynh/giáo viên tự soạn. `answers[0]` là đáp án đúng. */
export type CustomQuestion = { id: string; prompt: string; answers: string[]; /** Khóa tài nguyên trong theme pack. */ image?: string };

export const CUSTOM_MIN = 6;
export const CUSTOM_REGION_ID = "bo-cau-hoi";

function toItem(q: CustomQuestion, tier: (typeof TIERS)[number]): Item | null {
  const answers = q.answers.map((a) => a.trim()).filter(Boolean);
  if (!q.prompt.trim() || answers.length < 2) return null;
  const choices = shuffle(
    mulberry32(hashString(q.id)),
    answers.map((text, i) => ({ id: `a${i}`, text })),
  );
  const payload: MultipleChoicePayload = { ...(q.image ? { visuals: [{ asset: q.image, count: 1 }] } : {}), choices, answerId: "a0" };
  return {
    id: `custom:${tier}:${q.id}`,
    skillId: "custom.quiz",
    tier,
    difficulty: 1,
    minigame: "multiple-choice",
    prompt: q.prompt.trim(),
    promptLang: "vi-VN",
    hints: ["Đọc kỹ câu hỏi nhé!", "Loại bớt những đáp án chắc chắn sai.", `Đáp án đúng: ${answers[0]}`],
    payload,
  };
}

/** Dựng "Đảo Của Em" từ bộ câu hỏi tự soạn; chưa đủ câu thì trả về null (đảo chưa hiện). */
export function buildCustomSubject(questions: CustomQuestion[]): SubjectModule | null {
  const items = TIERS.flatMap((tier) => questions.map((q) => toItem(q, tier))).filter((i): i is Item => i !== null);
  if (items.length < CUSTOM_MIN * TIERS.length) return null;
  const id = CUSTOM_REGION_ID;
  return {
    id: "custom",
    island: { id: "cua-em", name: "Đảo Của Em", icon: "island-custom", color: "#ec4899", mapPosition: { x: 26, y: 22 } },
    skills: [{ id: "custom.quiz", name: "Bộ câu hỏi của bố mẹ", tiers: [...TIERS] }],
    regions: [
      {
        id,
        islandId: "cua-em",
        name: "Bộ câu hỏi của bố mẹ",
        skills: ["custom.quiz"],
        nodes: [
          { id: `${id}.practice-1`, kind: "practice", title: "Luyện tập 1" },
          { id: `${id}.practice-2`, kind: "practice", title: "Luyện tập 2" },
          { id: `${id}.practice-3`, kind: "practice", title: "Luyện tập 3" },
          { id: `${id}.challenge`, kind: "challenge", title: "Hộ Vệ Đảo Của Em" },
        ],
      },
    ],
    lessons: [],
    items,
  };
}

const FILE_FORMAT = "qdtt-questions";

const QuestionFileSchema = z.object({
  format: z.literal(FILE_FORMAT),
  version: z.literal(1),
  questions: z
    .array(
      z.object({
        id: z.string().min(1),
        prompt: z.string().trim().min(1).max(160),
        answers: z.array(z.string().max(60)).min(2).max(4),
        image: z.string().min(1).max(40).optional(),
      }),
    )
    .max(500),
});

/** Nội dung file .json để chia sẻ bộ câu hỏi. */
export function exportQuestions(questions: CustomQuestion[]): string {
  return JSON.stringify({ format: FILE_FORMAT, version: 1, questions }, null, 2);
}

export function parseQuestionsFile(text: string): { ok: true; value: CustomQuestion[] } | { ok: false; error: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "not-json" };
  }
  const r = QuestionFileSchema.safeParse(data);
  return r.success ? { ok: true, value: r.data.questions } : { ok: false, error: "invalid-format" };
}

/** Thêm câu nhập vào cuối, bỏ câu trùng id. */
export function mergeQuestions(current: CustomQuestion[], incoming: CustomQuestion[]): CustomQuestion[] {
  const ids = new Set(current.map((q) => q.id));
  return [...current, ...incoming.filter((q) => !ids.has(q.id))];
}
