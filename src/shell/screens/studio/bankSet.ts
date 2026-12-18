import { assetDef } from "../../../assets/theme";
import { questionProblem, type CustomQuestion } from "../../../content/custom";
import type { MultipleChoicePayload, Region, SubjectModule, Tier } from "../../../content/types";
import { mulberry32, shuffle } from "../../../lib/random";

const usable = (s: SubjectModule, region: Region, tier: Tier) =>
  (s.items ?? []).filter((i) => i.minigame === "multiple-choice" && i.tier === tier && region.skills.includes(i.skillId));

/** Các vùng có câu trắc nghiệm soạn sẵn cho dải tuổi (Toán dùng "Tạo nhanh đề Toán" riêng). */
export function bankRegions(subjects: readonly SubjectModule[], tier: Tier): { subject: SubjectModule; region: Region; count: number }[] {
  return subjects.flatMap((subject) =>
    subject.regions.map((region) => ({ subject, region, count: usable(subject, region, tier).length })).filter((r) => r.count > 0),
  );
}

/**
 * Chép câu trắc nghiệm của ngân hàng sang câu tự soạn (chưa có id/bộ đề): đáp án đúng lên đầu; phương án chỉ có hình
 * → chữ là tên hình + `pictureOnly` để bé vẫn chỉ thấy hình như bản gốc.
 */
export function bankQuestions(subjects: readonly SubjectModule[], regionId: string, tier: Tier, count: number, seed: number): Omit<CustomQuestion, "id">[] {
  const subject = subjects.find((s) => s.regions.some((r) => r.id === regionId));
  const region = subject?.regions.find((r) => r.id === regionId);
  if (!subject || !region) return [];
  const picked = shuffle(mulberry32(seed), usable(subject, region, tier));
  return picked
    .map((item) => {
    const p = item.payload as MultipleChoicePayload;
    const ordered = [...p.choices].sort((a, b) => Number(b.id === p.answerId) - Number(a.id === p.answerId));
    const answers = ordered.map((c) => c.text ?? (c.asset ? assetDef(c.asset).label : ""));
    const images = ordered.map((c) => c.asset ?? null);
    const pictureOnly = ordered.some((c) => c.asset && !c.text);
    const visual = p.visuals?.length === 1 ? p.visuals[0]!.asset : undefined;
    return {
      kind: "choice" as const,
      prompt: item.prompt,
      answers,
      ...(visual ? { image: visual } : {}),
      ...(images.some(Boolean) ? { answerImages: images } : {}),
      ...(pictureOnly ? { pictureOnly: true } : {}),
      ...(p.passage ? { passage: p.passage } : {}),
    };
    })
    .filter((q) => questionProblem({ id: "check", ...q }) === null)
    .slice(0, count);
}
