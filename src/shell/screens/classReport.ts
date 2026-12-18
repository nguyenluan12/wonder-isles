/**
 * Báo cáo cả lớp (giáo viên / gia đình nhiều con): mỗi hồ sơ một dòng, xuất CSV cho Excel.
 * Thuần — test ở classReport.test.ts.
 */
import { CUSTOM_MIN, type CustomQuestion } from "../../content/custom";
import type { SubjectModule } from "../../content/types";
import { isRegionConquered, totalStars } from "../../core/progression";
import type { ProfileReport } from "../../state/gameStore";
import { assignmentStatus, type AssignmentStatus } from "../suggest";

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
  /** Bài được giao và tiến độ. */
  assigned: AssignmentStatus | null;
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
    assigned: assignmentStatus(subjects, tier, progress, report.settings.assignedRegion),
  };
}

const HEADER = ["Tên", "Tuổi", "Sao", "Vùng chinh phục", "Phút tuần này", "Kỹ năng cần luyện", "Lỗi hay gặp", "Bài được giao"];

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
    r.assigned ? `${r.assigned.regionName} (${r.assigned.conquered ? "xong" : `${r.assigned.done}/${r.assigned.total}`})` : "",
  ])];
  return "﻿" + lines.map((l) => l.map(cell).join(",")).join("\r\n");
}

export type RegionResults = {
  regionName: string;
  nodes: { id: string; title: string }[];
  rows: { id: string; name: string; stars: (number | null)[]; mastery: number | null }[];
};

/**
 * Kết quả một vùng (hoặc bộ đề tự soạn) cho cả lớp: sao từng chặng (null = chưa xong) và thành thạo trung bình
 * các kỹ năng của vùng mà bé đã học. Bé ở dải tuổi không có vùng này thì không hiện.
 */
export function regionResults(reports: readonly ProfileReport[], regionId: string, subjects: readonly SubjectModule[]): RegionResults | null {
  const subject = subjects.find((s) => s.regions.some((r) => r.id === regionId));
  const region = subject?.regions.find((r) => r.id === regionId);
  if (!subject || !region) return null;
  const rows = reports
    .filter((r) => region.skills.some((id) => subject.skills.find((k) => k.id === id)?.tiers.includes(r.profile.tier)))
    .map((r) => {
      const masteries = region.skills.map((id) => r.progress.skills[id]?.mastery).filter((m): m is number => m !== undefined);
      return {
        id: r.profile.id,
        name: r.profile.name,
        stars: region.nodes.map((n) => (r.progress.nodes[n.id]?.completed ? r.progress.nodes[n.id]!.stars : null)),
        mastery: masteries.length ? Math.round(masteries.reduce((a, b) => a + b, 0) / masteries.length) : null,
      };
    });
  return { regionName: region.name, nodes: region.nodes.map((n) => ({ id: n.id, title: n.title })), rows };
}

export type ClassInsights = {
  played: number;
  total: number;
  /** Kỹ năng yếu nhất (dưới 70%) của nhiều bạn nhất. */
  weakSkills: { name: string; count: number }[];
  /** Lỗi hay gặp nhất của nhiều bạn nhất. */
  errors: { tag: string; count: number }[];
};

const tally = (keys: string[]) =>
  [...keys.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);

/** Nhìn cả lớp một lượt: bao nhiêu bạn đã chơi tuần này, kỹ năng và lỗi chung để giáo viên ôn cho cả lớp. */
export function classInsights(rows: readonly ClassRow[]): ClassInsights {
  return {
    played: rows.filter((r) => r.weekMinutes > 0).length,
    total: rows.length,
    weakSkills: tally(rows.flatMap((r) => (r.weakest && r.weakest.mastery < 70 ? [r.weakest.name] : []))).map(([name, count]) => ({ name, count })),
    errors: tally(rows.flatMap((r) => (r.topError ? [r.topError] : []))).map(([tag, count]) => ({ tag, count })),
  };
}

export type QuestionResult = { id: string; prompt: string; tried: number; missed: number; missedBy: string[] };

/** Từng câu của một bộ đề tự soạn: bao nhiêu bạn đã gặp, bao nhiêu bạn từng sai ở lần thử đầu — câu khó nhất lên trước. */
export function questionResults(reports: readonly ProfileReport[], questions: readonly CustomQuestion[]): QuestionResult[] {
  const rows = questions.map((q) => {
    const tallies = reports.map((r) => ({ name: r.profile.name, t: r.progress.questions?.[q.id] }));
    const tried = tallies.filter((x) => x.t && x.t.right + x.t.wrong > 0);
    const missedBy = tried.filter((x) => x.t!.wrong > 0).map((x) => x.name);
    return { id: q.id, prompt: q.prompt, tried: tried.length, missed: missedBy.length, missedBy };
  });
  const rate = (r: QuestionResult) => (r.tried ? r.missed / r.tried : -1);
  return rows.sort((a, b) => rate(b) - rate(a) || b.missed - a.missed);
}

/**
 * Bộ ôn từ câu nhiều bạn sai: chép các câu từng bị sai (khó nhất trước) sang bộ mới; thiếu thì thêm câu khác của bộ
 * cho đủ CUSTOM_MIN để bộ hiện trên Đảo Của Em. Câu chép có id mới — sửa bộ ôn không ảnh hưởng bộ gốc.
 */
export function reviewQuestions(questions: readonly CustomQuestion[], results: readonly QuestionResult[], setId: string, setName: string): CustomQuestion[] {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const missed = results.filter((r) => r.missed > 0).map((r) => r.id);
  const rest = results.filter((r) => r.missed === 0).map((r) => r.id);
  const picked = [...missed, ...rest.slice(0, Math.max(0, CUSTOM_MIN - missed.length))];
  return picked
    .map((id) => byId.get(id))
    .filter((q): q is CustomQuestion => q !== undefined)
    .map((q, i) => ({ ...q, id: `${setId}-${i + 1}`, setId, setName }));
}

/** Bảng kết quả một vùng ra CSV (BOM + CRLF như `classCsv`): sao từng chặng (trống = chưa xong) và thành thạo. */
export function regionResultsCsv(table: RegionResults): string {
  const lines = [
    ["Tên", ...table.nodes.map((n) => n.title), "Thành thạo (%)"],
    ...table.rows.map((r) => [r.name, ...r.stars.map((s) => (s === null ? "" : s)), r.mastery ?? ""]),
  ];
  return "﻿" + lines.map((l) => l.map(cell).join(",")).join("\r\n");
}
