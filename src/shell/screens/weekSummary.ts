/**
 * "Tuần này của bé": vài câu nhận xét bằng lời thường cho phụ huynh (thuần — test ở weekSummary.test.ts).
 * Mỗi dòng là một khóa i18n `summary.<key>` kèm giá trị.
 */
import type { SubjectModule } from "../../content/types";
import type { ProfileReport } from "../../state/gameStore";
import { classRow } from "./classReport";

export type SummaryLine = { key: string; values: Record<string, string | number> };

const STEADY_DAYS = 5;

export function weekSummary(report: ProfileReport, subjects: readonly SubjectModule[]): SummaryLine[] {
  const { profile, progress, week } = report;
  const name = profile.name;
  const row = classRow(report, subjects);
  const skills = subjects.flatMap((s) => s.skills.filter((k) => k.tiers.includes(profile.tier)));
  const started = skills.filter((k) => progress.skills[k.id]).map((k) => ({ skill: k.name, mastery: progress.skills[k.id]!.mastery }));
  if (started.length === 0 && row.stars === 0 && row.weekMinutes === 0) return [{ key: "new", values: { name } }];

  const lines: SummaryLine[] = [];
  const days = week.filter((d) => d.seconds > 0).length;
  if (row.weekMinutes === 0) lines.push({ key: "idle", values: { name } });
  else lines.push({ key: days >= STEADY_DAYS ? "timeSteady" : "time", values: { name, minutes: row.weekMinutes, days } });
  lines.push({ key: "progress", values: { stars: row.stars, done: row.conquered, total: row.regionsTotal } });

  const strong = started.length ? started.reduce((a, b) => (b.mastery > a.mastery ? b : a)) : null;
  const weak = started.length ? started.reduce((a, b) => (b.mastery < a.mastery ? b : a)) : null;
  const showStrong = !!strong && strong.mastery >= 70;
  if (showStrong) lines.push({ key: "strong", values: strong });
  // Chỉ một kỹ năng đã học: hoặc "vững nhất" hoặc "nên luyện thêm", không nói cả hai về cùng kỹ năng.
  if (weak && weak.mastery < 70 && !(showStrong && weak === strong)) lines.push({ key: "weak", values: weak });

  if (row.assigned) {
    lines.push(
      row.assigned.conquered
        ? { key: "assignedDone", values: { region: row.assigned.regionName } }
        : { key: "assigned", values: { region: row.assigned.regionName, done: row.assigned.done, total: row.assigned.total } },
    );
  } else if (lines.some((l) => l.key === "weak")) {
    lines.push({ key: "tipAssign", values: {} });
  }
  return lines;
}
