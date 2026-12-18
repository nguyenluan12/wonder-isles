/** Chuyển báo cáo hồ sơ ↔ bản tóm tắt gửi lên lớp học qua mạng (`platform/remote/classes.ts`). */
import type { ClassMember, MemberReport } from "../platform/remote/classes";
import { DEFAULT_SETTINGS, emptyProgress, normalizeProfile } from "../platform/storage/model";
import type { ProfileReport } from "./gameStore";

export function memberReport(r: ProfileReport): MemberReport {
  const { nodes, skills, errorTags, questions } = r.progress;
  return {
    v: 1,
    age: r.profile.age,
    tier: r.profile.tier,
    companionSpecies: r.profile.companionSpecies,
    week: r.week,
    progress: { nodes, skills, errorTags, ...(questions ? { questions } : {}) },
    assignedRegion: r.settings.assignedRegion ?? null,
  };
}

/** Dựng lại báo cáo kiểu `ProfileReport` từ dòng thành viên, để dùng chung bảng lớp / kết quả vùng của giáo viên. */
export function memberToReport(m: ClassMember): ProfileReport {
  const r = m.report;
  return {
    profile: normalizeProfile({ id: m.id, name: m.name, age: r?.age ?? 6, tier: r?.tier ?? "choi", companionSpecies: r?.companionSpecies ?? "cu-meo" }),
    progress: { ...emptyProgress(m.id), ...(r?.progress ?? {}) },
    settings: { ...DEFAULT_SETTINGS, assignedRegion: r?.assignedRegion ?? null },
    playedToday: 0,
    week: r?.week ?? [],
    homeWeek: 0,
  };
}

