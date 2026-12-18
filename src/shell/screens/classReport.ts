/**
 * Báo cáo cả lớp (giáo viên / gia đình nhiều con): mỗi hồ sơ một dòng, xuất CSV cho Excel.
 * Thuần — test ở classReport.test.ts.
 */
import type { SubjectModule } from "../../content/types";
import { isRegionConquered, totalStars } from "../../core/progression";
import type { ProfileReport } from "../../state/gameStore";

export type ClassRow = {
  id: string;
  name: string;
  age: number;
  stars: number;
  conquered: number;
  regionsTotal: number;
  weekMinutes: number;
  /** Kỹ năng đã học có độ thành thạo thấp nhất (cần luyện thêm). */
  weakest: { name: string; mastery: number } | null;
  /** Lỗi gặp nhiều nhất (errorTag). */
  topError: string | null;
};

export function classRow(report: ProfileReport, subjects: readonly SubjectModule[]): ClassRow {
  const { profile, progress, week } = report;
  const tier = profile.tier;
  const regions = subjects.flatMap((s) => {
    const ok = new Set(s.skills.filter((k) => k.tiers.includes(tier)).map((k) => k.id));
    return s.regions.filter((r) => r.skills.some((id) => ok.has(id)));
  });
  const skills = subjects.flatMap((s) => s.skills.filter((k) => k.tiers.includes(tier)));
  const started = skills.filter((k) => progress.skills[k.id]).map((k) => ({ name: k.name, mastery: progress.skills[k.id].mastery }));
  const weakest = started.length ? started.reduce((a, b) => (b.mastery < a.mastery ? b : a)) : null;
  const errors = Object.entries(progress.errorTags).sort((a, b) => b[1] - a[1]);
  return {
    id: profile.id,
    name: profile.name,
    age: profile.age,
    stars: totalStars(progress.nodes),
    conquered: regions.filter((r) => isRegionConquered(r, progress.nodes)).length,
    regionsTotal: regions.length,
    weekMinutes: Math.round(week.reduce((sum, d) => sum + d.seconds, 0) / 60),
    weakest,
    topError: errors[0]?.[0] ?? null,
  };
}

const HEADER = ["Tên", "Tuổi", "Sao", "Vùng chinh phục", "Phút tuần này", "Kỹ năng cần luyện", "Lỗi hay gặp"];

function cell(v: string | number): string {
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** CSV có BOM UTF-8 + xuống dòng CRLF để Excel mở đúng tiếng Việt. */
export function classCsv(rows: readonly ClassRow[], errorLabel: (tag: string) => string): string {
  const lines = [HEADER, ...rows.map((r) => [
    r.name,
    r.age,
    r.stars,
    `${r.conquered}/${r.regionsTotal}`,
    r.weekMinutes,
    r.weakest ? `${r.weakest.name} (${r.weakest.mastery}%)` : "",
    r.topError ? errorLabel(r.topError) : "",
  ])];
  return "﻿" + lines.map((l) => l.map(cell).join(",")).join("\r\n");
}
