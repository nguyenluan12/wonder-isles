import { englishSubject } from "../subjects/english";
import { mathSubject } from "../subjects/math";
import { physicsSubject } from "../subjects/physics";
import type { Region, SubjectModule } from "./types";

/** Thêm môn mới: import module của môn và thêm vào danh sách này. */
export const SUBJECTS: readonly SubjectModule[] = [mathSubject, englishSubject, physicsSubject];

export function findRegion(regionId: string): { subject: SubjectModule; region: Region } | null {
  for (const subject of SUBJECTS) {
    const region = subject.regions.find((r) => r.id === regionId);
    if (region) return { subject, region };
  }
  return null;
}
