import { englishSubject } from "../subjects/english";
import { mathSubject } from "../subjects/math";
import { physicsSubject } from "../subjects/physics";
import { vietnameseSubject } from "../subjects/vietnamese";
import { lifeSubject } from "../subjects/life";
import type { Region, SubjectModule } from "./types";

/** Thêm môn mới: import module của môn và thêm vào danh sách này. */
export const SUBJECTS: readonly SubjectModule[] = [mathSubject, vietnameseSubject, englishSubject, physicsSubject, lifeSubject];

/** "Đảo Của Em" dựng từ câu hỏi phụ huynh tự soạn (đặt lúc chạy, xem state/gameStore). */
let customSubject: SubjectModule | null = null;

export function setCustomSubject(subject: SubjectModule | null): void {
  customSubject = subject;
}

/** Mọi đảo đang có: các môn cố định + đảo tự soạn (nếu đủ câu). Giao diện dùng hàm này thay cho SUBJECTS. */
export function getSubjects(): readonly SubjectModule[] {
  return customSubject ? [...SUBJECTS, customSubject] : SUBJECTS;
}

export function findRegion(regionId: string): { subject: SubjectModule; region: Region } | null {
  for (const subject of getSubjects()) {
    const region = subject.regions.find((r) => r.id === regionId);
    if (region) return { subject, region };
  }
  return null;
}
