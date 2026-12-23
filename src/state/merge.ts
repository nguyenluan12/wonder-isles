import type { FogState } from "../core/fog";
import type { NodeResult } from "../core/progression";
import type { SkillProgress } from "../core/skill";
import { mergeHome } from "../core/home";
import { mergeLedger } from "../core/wallet";
import { withLedger, type Profile, type ProfileProgress } from "../platform/storage/model";

function mergeRecords<T>(a: Record<string, T>, b: Record<string, T>, pick: (x: T, y: T) => T): Record<string, T> {
  const out: Record<string, T> = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = k in out ? pick(out[k], v) : v;
  return out;
}

const node = (x: NodeResult, y: NodeResult): NodeResult => ({
  completed: x.completed || y.completed,
  stars: Math.max(x.stars, y.stars) as NodeResult["stars"],
});

/** Chọn bản "tiến xa hơn" một cách tất định (để gộp có tính giao hoán). */
const skill = (x: SkillProgress, y: SkillProgress): SkillProgress => {
  const key = (s: SkillProgress) => [s.mastery, s.difficulty, s.correctStreak, -s.wrongStreak];
  const [kx, ky] = [key(x), key(y)];
  for (let i = 0; i < kx.length; i++) if (kx[i] !== ky[i]) return kx[i] > ky[i] ? x : y;
  return x;
};

const fog = (x: FogState, y: FogState): FogState =>
  x.nextReviewAt !== y.nextReviewAt ? (x.nextReviewAt > y.nextReviewAt ? x : y) : x.intervalDays >= y.intervalDays ? x : y;

/**
 * Gộp tiến trình từ hai thiết bị mà không bao giờ làm mất thành tích:
 * nút (hoàn thành = OR, sao = max), kỹ năng (bản tiến xa hơn), lịch ôn (lần ôn muộn hơn), lỗi (số lần lớn hơn).
 * Giao hoán và lũy đẳng — thứ tự đồng bộ không quan trọng.
 */
export function mergeProgress(a: ProfileProgress, b: ProfileProgress): ProfileProgress {
  return {
    profileId: a.profileId,
    nodes: mergeRecords(a.nodes, b.nodes, node),
    skills: mergeRecords(a.skills, b.skills, skill),
    regions: mergeRecords(a.regions, b.regions, fog),
    errorTags: mergeRecords(a.errorTags, b.errorTags, Math.max),
    ...(a.questions || b.questions
      ? { questions: mergeRecords(a.questions ?? {}, b.questions ?? {}, (x, y) => ({ right: Math.max(x.right, y.right), wrong: Math.max(x.wrong, y.wrong) })) }
      : {}),
    ...(a.badges || b.badges ? { badges: [...new Set([...(a.badges ?? []), ...(b.badges ?? [])])].sort() } : {}),
  };
}

/**
 * Gộp hồ sơ từ hai thiết bị. `primary` là bản "thắng" cho các trường thường (tên, tuổi, phụ kiện đang đeo, bố trí nhà);
 * sổ cái vỏ sò và đồ đã sở hữu thì hợp lại — không mất vỏ, không mất đồ đã mua; nhà gộp theo từng phòng (`mergeHome`).
 */
export function mergeProfile(primary: Profile, other: Profile): Profile {
  const accessories = [...new Set([...primary.accessories, ...other.accessories])];
  return withLedger({ ...primary, accessories, home: mergeHome(primary.home, other.home) }, mergeLedger(primary.ledger, other.ledger));
}
